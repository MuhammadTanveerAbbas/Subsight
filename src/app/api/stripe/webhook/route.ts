import Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getStripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase/service'
import { isProStatus } from '@/lib/billing'
import { NextRequest } from 'next/server'

type ProfileRow = { id: string }

function idOf(value: unknown): string | null {
  if (!value) return null
  if (typeof value === 'string') return value
  if (typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return typeof id === 'string' ? id : null
  }
  return null
}

function isResourceMissing(err: unknown): boolean {
  return (err as { code?: string })?.code === 'resource_missing'
}

function getSubscriptionPeriodEnd(sub: Stripe.Subscription): string | null {
  const itemEnds = sub.items?.data
    ?.map((item) => item.current_period_end)
    .filter((value): value is number => typeof value === 'number') ?? []
  const legacyEnd = (sub as unknown as { current_period_end?: number }).current_period_end
  if (typeof legacyEnd === 'number') itemEnds.push(legacyEnd)
  if (itemEnds.length === 0) return null
  return new Date(Math.max(...itemEnds) * 1000).toISOString()
}

function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const parent = invoice.parent
  if (parent && parent.type === 'subscription_details' && parent.subscription_details) {
    const id = idOf(parent.subscription_details.subscription)
    if (id) return id
  }
  return idOf((invoice as unknown as { subscription?: unknown }).subscription)
}

async function findProfile(
  supabase: SupabaseClient,
  by: { customerId?: string | null; subscriptionId?: string | null; userId?: string | null },
): Promise<ProfileRow | null> {
  const lookups: Array<[string, string]> = []
  if (by.customerId) lookups.push(['stripe_customer_id', by.customerId])
  if (by.subscriptionId) lookups.push(['stripe_subscription_id', by.subscriptionId])
  if (by.userId) lookups.push(['id', by.userId])

  for (const [column, value] of lookups) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq(column, value)
      .maybeSingle()
    if (error) throw new Error(`Profile lookup failed: ${error.message}`)
    if (data) return data as ProfileRow
  }
  return null
}

async function updateProfile(
  supabase: SupabaseClient,
  profileId: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', profileId)
  if (error) throw new Error(`Profile update failed: ${error.message}`)
}

async function applySubscription(
  supabase: SupabaseClient,
  sub: Stripe.Subscription,
  options: {
    profileId?: string | null
    customerId?: string | null
    clearSubscriptionId?: boolean
  } = {},
): Promise<void> {
  const customerId = options.customerId ?? idOf(sub.customer)
  const metadata = sub.metadata ?? {}
  const profile = options.profileId
    ? { id: options.profileId }
    : await findProfile(supabase, {
        customerId,
        subscriptionId: sub.id,
        userId: metadata.supabase_user_id ?? metadata.user_id ?? null,
      })

  if (!profile) {
    console.warn('[Stripe Webhook] No profile found for subscription', {
      subscriptionId: sub.id,
      customerId,
    })
    return
  }

  const patch: Record<string, unknown> = {
    stripe_subscription_id: options.clearSubscriptionId ? null : sub.id,
    subscription_status: sub.status,
    subscription_tier: isProStatus(sub.status) ? 'pro' : 'free',
    current_period_end: getSubscriptionPeriodEnd(sub),
  }
  if (customerId) patch.stripe_customer_id = customerId

  await updateProfile(supabase, profile.id, patch)
}

async function handleCheckoutSession(
  supabase: SupabaseClient,
  stripe: Stripe,
  session: Stripe.Checkout.Session,
): Promise<void> {
  if (session.mode !== 'subscription') return

  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
    console.info('[Stripe Webhook] Checkout session awaiting payment', {
      sessionId: session.id,
      paymentStatus: session.payment_status,
    })
    return
  }

  const customerId = idOf(session.customer)
  const subscriptionRef = session.subscription
  const metadata = session.metadata ?? {}
  const userId =
    session.client_reference_id ?? metadata.user_id ?? metadata.supabase_user_id ?? null

  let subscription: Stripe.Subscription | null = null
  if (subscriptionRef) {
    if (typeof subscriptionRef === 'string') {
      try {
        subscription = await stripe.subscriptions.retrieve(subscriptionRef)
      } catch (err) {
        if (isResourceMissing(err)) {
          console.warn('[Stripe Webhook] Checkout subscription not found', {
            sessionId: session.id,
            subscriptionId: subscriptionRef,
          })
          return
        }
        throw err
      }
    } else {
      subscription = subscriptionRef
    }
  }

  const profile = await findProfile(supabase, {
    customerId,
    subscriptionId: subscription?.id ?? idOf(subscriptionRef),
    userId,
  })

  if (!profile) {
    console.warn('[Stripe Webhook] No profile found for checkout session', {
      sessionId: session.id,
      customerId,
      userId,
    })
    return
  }

  if (subscription) {
    await applySubscription(supabase, subscription, { profileId: profile.id, customerId })
  } else if (customerId) {
    await updateProfile(supabase, profile.id, { stripe_customer_id: customerId })
  }
}

async function handleInvoiceEvent(
  supabase: SupabaseClient,
  stripe: Stripe,
  invoice: Stripe.Invoice,
  eventType: 'invoice.paid' | 'invoice.payment_failed',
): Promise<void> {
  const subscriptionId = getInvoiceSubscriptionId(invoice)
  if (!subscriptionId) return

  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId)
    await applySubscription(supabase, subscription, { customerId: idOf(invoice.customer) })
  } catch (err) {
    if (isResourceMissing(err)) {
      console.info('[Stripe Webhook] Invoice subscription not found', {
        eventType,
        subscriptionId,
      })
      return
    }
    throw err
  }
}

async function resolveSubscriptionIdFromPaymentIntent(
  stripe: Stripe,
  paymentIntentId: string,
): Promise<string | null> {
  const invoicePayments = stripe.invoicePayments.list({
    payment: { type: 'payment_intent', payment_intent: paymentIntentId },
    status: 'paid',
  })

  for await (const invoicePayment of invoicePayments) {
    const invoiceId = idOf(invoicePayment.invoice)
    if (!invoiceId) continue
    const invoice = await stripe.invoices.retrieve(invoiceId)
    const subscriptionId = getInvoiceSubscriptionId(invoice)
    if (subscriptionId) return subscriptionId
  }
  return null
}

async function cancelSubscriptionAndSync(
  supabase: SupabaseClient,
  stripe: Stripe,
  subscriptionId: string,
  customerId: string | null,
  profileId: string | null,
): Promise<void> {
  let canceled: Stripe.Subscription | null = null
  try {
    canceled = await stripe.subscriptions.cancel(subscriptionId)
  } catch (err) {
    if (!isResourceMissing(err)) throw err
  }

  if (canceled) {
    await applySubscription(supabase, canceled, {
      profileId,
      customerId,
      clearSubscriptionId: true,
    })
    return
  }

  const profile = profileId
    ? { id: profileId }
    : await findProfile(supabase, { customerId, subscriptionId })
  if (profile) {
    await updateProfile(supabase, profile.id, {
      subscription_tier: 'free',
      subscription_status: 'canceled',
      stripe_subscription_id: null,
    })
  }
}

async function handleRiskEvent(
  supabase: SupabaseClient,
  stripe: Stripe,
  event: Stripe.Event,
): Promise<void> {
  let chargeId: string | null = null
  let paymentIntentId: string | null = null
  let customerId: string | null = null
  let shouldCancel = false
  let details: Record<string, unknown> = {}

  if (event.type === 'charge.refunded') {
    const charge = event.data.object as Stripe.Charge
    chargeId = charge.id
    paymentIntentId = idOf(charge.payment_intent)
    customerId = idOf(charge.customer)
    const fullyRefunded =
      charge.refunded ||
      (charge.amount > 0 && charge.amount_refunded >= charge.amount)
    details = {
      amount: charge.amount,
      amountRefunded: charge.amount_refunded,
      fullyRefunded,
    }
    shouldCancel = fullyRefunded
  } else if (event.type === 'charge.dispute.created') {
    const dispute = event.data.object as Stripe.Dispute
    chargeId = idOf(dispute.charge)
    paymentIntentId = idOf(dispute.payment_intent)
    details = {
      amount: dispute.amount,
      reason: dispute.reason,
      status: dispute.status,
    }
    shouldCancel = true
  } else if (event.type === 'radar.early_fraud_warning.created') {
    const warning = event.data.object as Stripe.Radar.EarlyFraudWarning
    chargeId = idOf(warning.charge)
    paymentIntentId = idOf(warning.payment_intent)
    details = {
      fraudType: warning.fraud_type,
      actionable: warning.actionable,
    }
    shouldCancel = true
  }

  if (!paymentIntentId && chargeId) {
    const charge = await stripe.charges.retrieve(chargeId)
    paymentIntentId = idOf(charge.payment_intent)
    if (!customerId) customerId = idOf(charge.customer)
  }

  let subscriptionId: string | null = null
  if (paymentIntentId) {
    subscriptionId = await resolveSubscriptionIdFromPaymentIntent(stripe, paymentIntentId)
  }

  const profile = await findProfile(supabase, { customerId, subscriptionId })

  console.warn('[Stripe Webhook] Risk event', {
    type: event.type,
    eventId: event.id,
    chargeId,
    paymentIntentId,
    subscriptionId,
    customerId,
    profileId: profile?.id ?? null,
    ...details,
  })

  if (subscriptionId && shouldCancel) {
    await cancelSubscriptionAndSync(
      supabase,
      stripe,
      subscriptionId,
      customerId,
      profile?.id ?? null,
    )
  }
}

async function processEvent(
  supabase: SupabaseClient,
  stripe: Stripe,
  event: Stripe.Event,
): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      await handleCheckoutSession(supabase, stripe, event.data.object as Stripe.Checkout.Session)
      break
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.paused':
    case 'customer.subscription.resumed':
      await applySubscription(supabase, event.data.object as Stripe.Subscription)
      break
    case 'customer.subscription.deleted':
      await applySubscription(supabase, event.data.object as Stripe.Subscription, {
        clearSubscriptionId: true,
      })
      break
    case 'invoice.paid':
    case 'invoice.payment_failed':
      await handleInvoiceEvent(supabase, stripe, event.data.object as Stripe.Invoice, event.type)
      break
    case 'customer.subscription.trial_will_end': {
      const sub = event.data.object as Stripe.Subscription
      console.info('[Stripe Webhook] Trial will end', {
        eventId: event.id,
        subscriptionId: sub.id,
        trialEnd: sub.trial_end,
      })
      break
    }
    case 'charge.refunded':
    case 'charge.dispute.created':
    case 'radar.early_fraud_warning.created':
      await handleRiskEvent(supabase, stripe, event)
      break
    default:
      console.info('[Stripe Webhook] Unhandled event', { type: event.type, id: event.id })
  }

  const { error } = await supabase
    .from('processed_webhook_events')
    .insert({ id: event.id })
  if (error && error.code !== '23505') {
    throw new Error(`Failed to record webhook event: ${error.message}`)
  }
}

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!webhookSecret) {
    console.error('[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not set')
    return Response.json({ error: 'Webhook configuration error' }, { status: 500 })
  }

  const supabase = createServiceClient()
  if (!supabase) {
    console.error('[Stripe Webhook] Supabase service role credentials are not set')
    return Response.json({ error: 'Webhook configuration error' }, { status: 500 })
  }

  let stripe: Stripe
  try {
    stripe = getStripe()
  } catch (err) {
    console.error(
      '[Stripe Webhook] Stripe client unavailable',
      err instanceof Error ? err.message : 'Unknown error',
    )
    return Response.json({ error: 'Webhook configuration error' }, { status: 500 })
  }

  const signature = req.headers.get('stripe-signature')
  if (!signature) {
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const body = await req.text()

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error(
      '[Stripe Webhook] Invalid signature',
      err instanceof Error ? err.message : 'Unknown error',
    )
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  console.info('[Stripe Webhook] Received event', { type: event.type, id: event.id })

  const { data: existing, error: existingError } = await supabase
    .from('processed_webhook_events')
    .select('id')
    .eq('id', event.id)
    .maybeSingle()

  if (existingError) {
    console.error('[Stripe Webhook] Idempotency check failed', { id: event.id, error: existingError.message })
    return Response.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
  if (existing) {
    console.info('[Stripe Webhook] Duplicate event skipped', { id: event.id })
    return Response.json({ received: true })
  }

  try {
    await processEvent(supabase, stripe, event)
  } catch (err) {
    console.error('[Stripe Webhook] Processing failed', {
      id: event.id,
      type: event.type,
      error: err instanceof Error ? err.message : 'Unknown error',
    })
    return Response.json({ error: 'Webhook processing failed' }, { status: 500 })
  }

  return Response.json({ received: true })
}
