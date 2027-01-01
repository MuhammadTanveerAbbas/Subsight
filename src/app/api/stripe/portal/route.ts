import { getAuthenticatedUser } from '@/lib/api-auth'
import { getStripe } from '@/lib/stripe'
import { checkRateLimit } from '@/lib/rate-limit'
import { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedUser({ requireVerified: true })
  if (!auth.user) return Response.json({ error: auth.error }, { status: auth.status })

  const { supabase, user } = auth

  const rateCheck = await checkRateLimit(`portal:${user.id}`, 10, 60000)
  if (!rateCheck.success) {
    return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })
  }

  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL
    if (!appUrl) throw new Error('NEXT_PUBLIC_APP_URL is not set')
    const parsedAppUrl = new URL(appUrl)
    if (parsedAppUrl.protocol !== 'http:' && parsedAppUrl.protocol !== 'https:') {
      throw new Error('NEXT_PUBLIC_APP_URL must use http or https')
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('stripe_customer_id')
      .eq('id', user.id)
      .single()

    if (profileError) throw new Error(`Failed to load profile: ${profileError.message}`)

    if (!profile?.stripe_customer_id) {
      return Response.json({ error: 'No billing account found' }, { status: 403 })
    }

    const stripe = getStripe()
    const session = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${parsedAppUrl.origin}/dashboard?tab=billing`,
    })

    if (!session.url) throw new Error('Stripe did not return a portal URL')

    return Response.json({ url: session.url })
  } catch (err) {
    console.error('[Stripe Portal]', err instanceof Error ? err.message : 'Unknown error')
    return Response.json({ error: 'Failed to create portal session' }, { status: 500 })
  }
}
