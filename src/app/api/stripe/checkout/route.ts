import { randomBytes } from 'crypto'
import { getAuthenticatedUser } from '@/lib/api-auth'
import { PRO_TRIAL_DAYS, isProStatus } from '@/lib/billing'
import { getStripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase/service'
import { checkRateLimit } from '@/lib/rate-limit'
import { NextRequest } from 'next/server'

function getAppOrigin(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  if (!appUrl) throw new Error('NEXT_PUBLIC_APP_URL is not set')
  const parsed = new URL(appUrl)
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_APP_URL must use http or https')
  }
  return parsed.origin
}

function getPriceId(): string {
  const priceId = process.env.STRIPE_PRICE_ID
  if (!priceId) throw new Error('STRIPE_PRICE_ID is not set')
  return priceId
}

function createIntegrationIdentifier(): string {
  const suffix = Array.from(randomBytes(8), (byte) =>
    String.fromCharCode(97 + (byte % 26)),
  ).join('')
  return `subsight_checkout_${suffix}`
}

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedUser({ requireVerified: true })
  if (!auth.user) return Response.json({ error: auth.error }, { status: auth.status })

  const { supabase, user } = auth

  const rateCheck = await checkRateLimit(`checkout:${user.id}`, 10, 60000)
  if (!rateCheck.success) {
    return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })
  }

  try {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('stripe_customer_id, subscription_tier, subscription_status')
      .eq('id', user.id)
      .single()

    if (profileError) throw new Error(`Failed to load profile: ${profileError.message}`)

    if (
      profile?.subscription_tier === 'pro' &&
      isProStatus(profile.subscription_status)
    ) {
      return Response.json(
        { error: 'You already have an active Pro subscription' },
        { status: 409 },
      )
    }

    const appOrigin = getAppOrigin()
    const priceId = getPriceId()
    const stripe = getStripe()

    let customerId: string | null = profile?.stripe_customer_id ?? null
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email!,
        metadata: { supabase_user_id: user.id },
      })
      customerId = customer.id
      const admin = createServiceClient()
      if (!admin) throw new Error('Supabase service role credentials are not set')
      const { error: updateError } = await admin
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
      if (updateError) {
        throw new Error(`Failed to save Stripe customer: ${updateError.message}`)
      }
    }

    const metadata = { user_id: user.id }
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      subscription_data: {
        trial_period_days: PRO_TRIAL_DAYS,
        metadata,
      },
      metadata,
      integration_identifier: createIntegrationIdentifier(),
      success_url: `${appOrigin}/dashboard?tab=billing&checkout=success`,
      cancel_url: `${appOrigin}/dashboard?tab=billing&checkout=canceled`,
    })

    if (!session.url) throw new Error('Stripe did not return a checkout URL')

    return Response.json({ url: session.url })
  } catch (err) {
    console.error('[Stripe Checkout]', err instanceof Error ? err.message : 'Unknown error')
    return Response.json({ error: 'Failed to create checkout session' }, { status: 500 })
  }
}
