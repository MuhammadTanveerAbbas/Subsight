import { getAuthenticatedUser } from '@/lib/api-auth'
import { getStripe } from '@/lib/stripe'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { NextRequest } from 'next/server'

function isResourceMissing(err: unknown): boolean {
  return (err as { code?: string })?.code === 'resource_missing'
}

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedUser({ requireVerified: true })
  if (!auth.user) return Response.json({ error: auth.error }, { status: auth.status })

  const { supabase, user } = auth

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return Response.json({ error: 'Server configuration error' }, { status: 500 })

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('stripe_subscription_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    return Response.json({ error: 'Failed to load account billing data' }, { status: 500 })
  }

  if (profile?.stripe_subscription_id) {
    try {
      const stripe = getStripe()
      const subscription = await stripe.subscriptions.retrieve(profile.stripe_subscription_id)
      if (subscription.status !== 'canceled' && subscription.status !== 'incomplete_expired') {
        await stripe.subscriptions.cancel(profile.stripe_subscription_id)
      }
    } catch (err) {
      if (!isResourceMissing(err)) {
        console.error(
          '[Delete Account] Failed to cancel Stripe subscription',
          err instanceof Error ? err.message : 'Unknown error',
        )
        return Response.json(
          { error: 'Could not cancel your active subscription. Please try again.' },
          { status: 500 },
        )
      }
    }
  }

  const adminClient = createAdminClient(url, key)

  const { error } = await adminClient.auth.admin.deleteUser(user.id)
  if (error) return Response.json({ error: error.message }, { status: 500 })

  return Response.json({ success: true })
}
