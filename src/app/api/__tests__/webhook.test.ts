import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockCreateServiceClient = vi.fn()
const mockGetStripe = vi.fn()

vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: mockCreateServiceClient,
}))

vi.mock('@/lib/stripe', () => ({
  getStripe: mockGetStripe,
}))

let infoSpy: ReturnType<typeof vi.spyOn>
let warnSpy: ReturnType<typeof vi.spyOn>
let errorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.resetModules()
  vi.restoreAllMocks()
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret'
  infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  delete process.env.STRIPE_WEBHOOK_SECRET
  infoSpy.mockRestore()
  warnSpy.mockRestore()
  errorSpy.mockRestore()
})

type ProfileRecord = {
  id: string
  stripe_customer_id?: string | null
  stripe_subscription_id?: string | null
}

type FakeSupabaseOptions = {
  existingEvent?: boolean
  profiles?: ProfileRecord[]
  eventLookupError?: { message: string } | null
  profileLookupError?: { message: string } | null
  updateError?: { message: string } | null
  insertError?: { message: string; code?: string } | null
}

function buildFakeSupabase(options: FakeSupabaseOptions = {}) {
  const profiles = options.profiles ?? []
  const updates: Array<{ patch: Record<string, unknown>; filters: Record<string, string> }> = []
  const inserts: Array<Record<string, unknown>> = []
  const profileLookups: Array<Record<string, string>> = []

  const from = vi.fn((table: string) => {
    if (table === 'processed_webhook_events') {
      return {
        select: vi.fn(() => ({
          eq: vi.fn((_col: string, value: string) => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: options.existingEvent ? { id: value } : null,
              error: options.eventLookupError ?? null,
            }),
          })),
        })),
        insert: vi.fn(async (row: Record<string, unknown>) => {
          inserts.push(row)
          return { error: options.insertError ?? null }
        }),
      }
    }

    if (table === 'profiles') {
      return {
        select: vi.fn(() => ({
          eq: vi.fn((col: string, value: string) => ({
            maybeSingle: vi.fn(async () => {
              if (options.profileLookupError) {
                return { data: null, error: options.profileLookupError }
              }
              profileLookups.push({ [col]: value })
              const found = profiles.find(
                (profile) => (profile as Record<string, unknown>)[col] === value,
              )
              return { data: found ? { id: found.id } : null, error: null }
            }),
          })),
        })),
        update: vi.fn((patch: Record<string, unknown>) => ({
          eq: vi.fn(async (col: string, value: string) => {
            updates.push({ patch, filters: { [col]: value } })
            return { error: options.updateError ?? null }
          }),
        })),
      }
    }

    throw new Error(`Unexpected table: ${table}`)
  })

  return { client: { from } as any, updates, inserts, profileLookups }
}

function asyncIterableOf<T>(items: T[]) {
  return {
    async *[Symbol.asyncIterator]() {
      for (const item of items) yield item
    },
  }
}

function buildMockStripe(event: unknown) {
  return {
    webhooks: {
      constructEvent: vi.fn().mockReturnValue(event),
    },
    subscriptions: {
      retrieve: vi.fn(),
      cancel: vi.fn(),
    },
    invoices: {
      retrieve: vi.fn(),
    },
    invoicePayments: {
      list: vi.fn().mockReturnValue(asyncIterableOf([])),
    },
    charges: {
      retrieve: vi.fn(),
    },
  }
}

function makeEvent(type: string, object: unknown, id = 'evt_test_1') {
  return { id, type, data: { object } }
}

function makeRequest(signature: string | null = 'sig_test') {
  const headers: Record<string, string> = {}
  if (signature) headers['stripe-signature'] = signature
  return new Request('https://example.com/api/stripe/webhook', {
    method: 'POST',
    headers,
    body: JSON.stringify({ ok: true }),
  }) as any
}

function subscription(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sub_123',
    object: 'subscription',
    status: 'active',
    customer: 'cus_123',
    metadata: {},
    items: { data: [{ current_period_end: 1767225600 }] },
    ...overrides,
  }
}

function invoice(overrides: Record<string, unknown> = {}) {
  return {
    id: 'in_123',
    object: 'invoice',
    customer: 'cus_123',
    parent: {
      type: 'subscription_details',
      subscription_details: { subscription: 'sub_123' },
    },
    ...overrides,
  }
}

async function runWebhook(
  event: unknown,
  fake: ReturnType<typeof buildFakeSupabase>,
  stripe = buildMockStripe(event),
  signature: string | null = 'sig_test',
) {
  mockCreateServiceClient.mockReturnValue(fake.client)
  mockGetStripe.mockReturnValue(stripe)
  const { POST } = await import('../stripe/webhook/route')
  const response = await POST(makeRequest(signature))
  const body = await response.json()
  return { response, body, stripe }
}

const PERIOD_END_ISO = new Date(1767225600 * 1000).toISOString()

describe('Stripe webhook endpoint', () => {
  it('returns 500 when STRIPE_WEBHOOK_SECRET is missing', async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET
    const fake = buildFakeSupabase()
    mockCreateServiceClient.mockReturnValue(fake.client)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body.error).toBe('Webhook configuration error')
    expect(fake.client.from).not.toHaveBeenCalled()
  })

  it('returns 500 when service role client is unavailable', async () => {
    mockCreateServiceClient.mockReturnValue(null)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body.error).toBe('Webhook configuration error')
  })

  it('returns 500 when Stripe client cannot be created', async () => {
    mockCreateServiceClient.mockReturnValue(buildFakeSupabase().client)
    mockGetStripe.mockImplementation(() => {
      throw new Error('STRIPE_SECRET_KEY is not set')
    })
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())

    expect(response.status).toBe(500)
  })

  it('returns 400 when the signature header is missing', async () => {
    const fake = buildFakeSupabase()
    const stripe = buildMockStripe(makeEvent('customer.subscription.updated', subscription()))
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest(null))
    const body = await response.json()

    expect(response.status).toBe(400)
    expect(body.error).toBe('Invalid signature')
    expect(stripe.webhooks.constructEvent).not.toHaveBeenCalled()
  })

  it('returns 400 when signature verification fails', async () => {
    const fake = buildFakeSupabase()
    const stripe = buildMockStripe(makeEvent('customer.subscription.updated', subscription()))
    stripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error('bad signature')
    })
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())
    const body = await response.json()

    expect(response.status).toBe(400)
    expect(body.error).toBe('Invalid signature')
    expect(fake.client.from).not.toHaveBeenCalled()
  })

  it('skips duplicate events without processing them again', async () => {
    const event = makeEvent('customer.subscription.updated', subscription({ status: 'active' }))
    const fake = buildFakeSupabase({ existingEvent: true })
    const stripe = buildMockStripe(event)
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.received).toBe(true)
    expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled()
    expect(fake.updates).toHaveLength(0)
    expect(fake.inserts).toHaveLength(0)
  })

  it('returns 500 when the idempotency lookup fails', async () => {
    const event = makeEvent('customer.subscription.updated', subscription())
    const fake = buildFakeSupabase({ eventLookupError: { message: 'db offline' } })
    const stripe = buildMockStripe(event)
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())

    expect(response.status).toBe(500)
    expect(fake.updates).toHaveLength(0)
  })

  it('grants Pro on paid checkout.session.completed and records the event', async () => {
    const sub = subscription({ status: 'active' })
    const event = makeEvent('checkout.session.completed', {
      id: 'cs_1',
      object: 'checkout.session',
      mode: 'subscription',
      payment_status: 'paid',
      customer: 'cus_123',
      subscription: 'sub_123',
      client_reference_id: 'user-1',
      metadata: { user_id: 'user-1' },
    })
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)
    stripe.subscriptions.retrieve.mockResolvedValue(sub)
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.received).toBe(true)
    expect(stripe.subscriptions.retrieve).toHaveBeenCalledWith('sub_123')
    expect(fake.updates).toEqual([
      {
        patch: {
          stripe_subscription_id: 'sub_123',
          subscription_status: 'active',
          subscription_tier: 'pro',
          current_period_end: PERIOD_END_ISO,
          stripe_customer_id: 'cus_123',
        },
        filters: { id: 'user-1' },
      },
    ])
    expect(fake.inserts).toEqual([{ id: 'evt_test_1' }])
  })

  it('grants Pro on trial checkout with no_payment_required and expanded objects', async () => {
    const trialSub = subscription({ status: 'trialing' })
    const event = makeEvent('checkout.session.completed', {
      id: 'cs_trial',
      object: 'checkout.session',
      mode: 'subscription',
      payment_status: 'no_payment_required',
      customer: { id: 'cus_123' },
      subscription: trialSub,
      metadata: { user_id: 'user-trial' },
    })
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-trial', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled()
    expect(fake.updates[0]!.patch).toMatchObject({
      subscription_tier: 'pro',
      subscription_status: 'trialing',
      stripe_subscription_id: 'sub_123',
      current_period_end: PERIOD_END_ISO,
    })
    expect(fake.inserts).toEqual([{ id: 'evt_test_1' }])
  })

  it('does not grant Pro when checkout payment is still unpaid', async () => {
    const event = makeEvent('checkout.session.completed', {
      id: 'cs_unpaid',
      object: 'checkout.session',
      mode: 'subscription',
      payment_status: 'unpaid',
      customer: 'cus_123',
      subscription: 'sub_123',
    })
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled()
    expect(fake.updates).toHaveLength(0)
    expect(fake.inserts).toEqual([{ id: 'evt_test_1' }])
  })

  it('handles a missing subscription on checkout gracefully', async () => {
    const event = makeEvent('checkout.session.completed', {
      id: 'cs_missing_sub',
      object: 'checkout.session',
      mode: 'subscription',
      payment_status: 'paid',
      customer: 'cus_123',
      subscription: 'sub_deleted',
    })
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)
    stripe.subscriptions.retrieve.mockRejectedValue(
      Object.assign(new Error('No such subscription'), { code: 'resource_missing' }),
    )
    mockCreateServiceClient.mockReturnValue(fake.client)
    mockGetStripe.mockReturnValue(stripe)
    const { POST } = await import('../stripe/webhook/route')

    const response = await POST(makeRequest())

    expect(response.status).toBe(200)
    expect(fake.updates).toHaveLength(0)
    expect(fake.inserts).toEqual([{ id: 'evt_test_1' }])
  })

  it('applies subscription updates found by customer id, keeping Pro for past_due', async () => {
    const event = makeEvent(
      'customer.subscription.updated',
      subscription({ status: 'past_due' }),
      'evt_past_due',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123', stripe_subscription_id: 'sub_123' }],
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates).toEqual([
      {
        patch: {
          stripe_subscription_id: 'sub_123',
          subscription_status: 'past_due',
          subscription_tier: 'pro',
          current_period_end: PERIOD_END_ISO,
          stripe_customer_id: 'cus_123',
        },
        filters: { id: 'user-1' },
      },
    ])
    expect(fake.inserts).toEqual([{ id: 'evt_past_due' }])
  })

  it('falls back to subscription metadata to find the profile', async () => {
    const event = makeEvent(
      'customer.subscription.created',
      subscription({
        id: 'sub_meta',
        status: 'trialing',
        customer: 'cus_other',
        metadata: { user_id: 'user-metadata' },
      }),
      'evt_metadata',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-metadata', stripe_customer_id: null, stripe_subscription_id: null }],
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.profileLookups).toEqual([
      { stripe_customer_id: 'cus_other' },
      { stripe_subscription_id: 'sub_meta' },
      { id: 'user-metadata' },
    ])
    expect(fake.updates[0]!.patch).toMatchObject({
      stripe_subscription_id: 'sub_meta',
      subscription_status: 'trialing',
      subscription_tier: 'pro',
      stripe_customer_id: 'cus_other',
    })
  })

  it('uses the max item period end and falls back to legacy current_period_end', async () => {
    const event = makeEvent(
      'customer.subscription.updated',
      subscription({
        items: { data: [{ current_period_end: 1767225600 }, { current_period_end: 1769904000 }] },
        current_period_end: 1767225600,
      }),
      'evt_period',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates[0]!.patch.current_period_end).toBe(
      new Date(1769904000 * 1000).toISOString(),
    )
  })

  it('downgrades to free and clears the subscription id on customer.subscription.deleted', async () => {
    const event = makeEvent(
      'customer.subscription.deleted',
      subscription({ status: 'canceled' }),
      'evt_deleted',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123', stripe_subscription_id: 'sub_123' }],
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates[0]!.patch).toMatchObject({
      stripe_subscription_id: null,
      subscription_status: 'canceled',
      subscription_tier: 'free',
    })
    expect(fake.inserts).toEqual([{ id: 'evt_deleted' }])
  })

  it('downgrades to free on customer.subscription.paused', async () => {
    const event = makeEvent(
      'customer.subscription.paused',
      subscription({ status: 'paused', items: { data: [{ current_period_end: 1767225600 }] } }),
      'evt_paused',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates[0]!.patch).toMatchObject({
      subscription_tier: 'free',
      subscription_status: 'paused',
    })
  })

  it('renews Pro on invoice.paid using the subscription retrieved from Stripe', async () => {
    const event = makeEvent('invoice.paid', invoice(), 'evt_invoice_paid')
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123', stripe_subscription_id: 'sub_123' }],
    })
    const stripe = buildMockStripe(event)
    stripe.subscriptions.retrieve.mockResolvedValue(subscription({ status: 'active' }))

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.retrieve).toHaveBeenCalledWith('sub_123')
    expect(fake.updates[0]!.patch).toMatchObject({
      subscription_tier: 'pro',
      subscription_status: 'active',
      stripe_subscription_id: 'sub_123',
      stripe_customer_id: 'cus_123',
    })
    expect(fake.inserts).toEqual([{ id: 'evt_invoice_paid' }])
  })

  it('marks past_due on invoice.payment_failed with legacy invoice subscription field', async () => {
    const event = makeEvent(
      'invoice.payment_failed',
      invoice({
        parent: null,
        subscription: 'sub_legacy',
        customer: 'cus_legacy',
      }),
      'evt_invoice_failed',
    )
    const fake = buildFakeSupabase({
      profiles: [
        {
          id: 'user-legacy',
          stripe_customer_id: 'cus_legacy',
          stripe_subscription_id: 'sub_legacy',
        },
      ],
    })
    const stripe = buildMockStripe(event)
    stripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_legacy', status: 'past_due', customer: 'cus_legacy' }),
    )

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.retrieve).toHaveBeenCalledWith('sub_legacy')
    expect(fake.updates[0]!.patch).toMatchObject({
      subscription_tier: 'pro',
      subscription_status: 'past_due',
      stripe_subscription_id: 'sub_legacy',
    })
    expect(fake.inserts).toEqual([{ id: 'evt_invoice_failed' }])
  })

  it('ignores invoices that are not linked to a subscription', async () => {
    const event = makeEvent(
      'invoice.paid',
      invoice({ parent: { type: 'quote_details', subscription_details: null, quote_details: {} } }),
      'evt_invoice_one_off',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled()
    expect(fake.updates).toHaveLength(0)
    expect(fake.inserts).toEqual([{ id: 'evt_invoice_one_off' }])
  })

  it('ignores invoice events when the subscription is missing', async () => {
    const event = makeEvent('invoice.paid', invoice(), 'evt_invoice_missing')
    const fake = buildFakeSupabase()
    const stripe = buildMockStripe(event)
    stripe.subscriptions.retrieve.mockRejectedValue(
      Object.assign(new Error('No such subscription'), { code: 'resource_missing' }),
    )

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates).toHaveLength(0)
    expect(fake.inserts).toEqual([{ id: 'evt_invoice_missing' }])
  })

  it('logs trial_will_end without changing the profile', async () => {
    const event = makeEvent(
      'customer.subscription.trial_will_end',
      subscription({ status: 'trialing', trial_end: 1767225600 }),
      'evt_trial_end',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates).toHaveLength(0)
    expect(infoSpy).toHaveBeenCalledWith(
      '[Stripe Webhook] Trial will end',
      expect.objectContaining({ eventId: 'evt_trial_end', subscriptionId: 'sub_123' }),
    )
    expect(fake.inserts).toEqual([{ id: 'evt_trial_end' }])
  })

  it('records unknown event types without side effects', async () => {
    const event = makeEvent('customer.created', { id: 'cus_123' }, 'evt_unknown')
    const fake = buildFakeSupabase()
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates).toHaveLength(0)
    expect(fake.inserts).toEqual([{ id: 'evt_unknown' }])
  })

  it('cancels the subscription on a full charge.refunded resolved via the charge fallback', async () => {
    const event = makeEvent(
      'charge.refunded',
      {
        id: 'ch_1',
        object: 'charge',
        payment_intent: null,
        customer: null,
        amount: 900,
        amount_refunded: 900,
        refunded: true,
      },
      'evt_refund_full',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-risk', stripe_customer_id: 'cus_123', stripe_subscription_id: 'sub_123' }],
    })
    const stripe = buildMockStripe(event)
    stripe.charges.retrieve.mockResolvedValue({
      id: 'ch_1',
      payment_intent: 'pi_1',
      customer: 'cus_123',
    })
    stripe.invoicePayments.list.mockReturnValue(
      asyncIterableOf([{ invoice: 'in_no_sub' }, { invoice: 'in_1' }]),
    )
    stripe.invoices.retrieve
      .mockResolvedValueOnce(invoice({ id: 'in_no_sub', parent: null }))
      .mockResolvedValueOnce(invoice({ id: 'in_1' }))
    stripe.subscriptions.cancel.mockResolvedValue(
      subscription({ id: 'sub_123', status: 'canceled' }),
    )

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(stripe.charges.retrieve).toHaveBeenCalledWith('ch_1')
    expect(stripe.invoicePayments.list).toHaveBeenCalledWith({
      payment: { type: 'payment_intent', payment_intent: 'pi_1' },
      status: 'paid',
    })
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith('sub_123')
    expect(fake.updates[0]!.patch).toMatchObject({
      stripe_subscription_id: null,
      subscription_status: 'canceled',
      subscription_tier: 'free',
      stripe_customer_id: 'cus_123',
    })
    expect(fake.inserts).toEqual([{ id: 'evt_refund_full' }])
  })

  it('does not cancel the subscription on a partial refund', async () => {
    const event = makeEvent(
      'charge.refunded',
      {
        id: 'ch_partial',
        object: 'charge',
        payment_intent: 'pi_partial',
        customer: 'cus_123',
        amount: 900,
        amount_refunded: 300,
        refunded: false,
      },
      'evt_refund_partial',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-risk', stripe_customer_id: 'cus_123', stripe_subscription_id: 'sub_123' }],
    })
    const stripe = buildMockStripe(event)
    stripe.invoicePayments.list.mockReturnValue(asyncIterableOf([]))

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.cancel).not.toHaveBeenCalled()
    expect(fake.updates).toHaveLength(0)
    expect(fake.inserts).toEqual([{ id: 'evt_refund_partial' }])
  })

  it('cancels the subscription on charge.dispute.created', async () => {
    const event = makeEvent(
      'charge.dispute.created',
      {
        id: 'dp_1',
        object: 'dispute',
        charge: 'ch_disputed',
        payment_intent: 'pi_dispute',
        amount: 900,
        reason: 'fraudulent',
        status: 'needs_response',
      },
      'evt_dispute',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-dispute', stripe_subscription_id: 'sub_dispute' }],
    })
    const stripe = buildMockStripe(event)
    stripe.invoicePayments.list.mockReturnValue(asyncIterableOf([{ invoice: 'in_dispute' }]))
    stripe.invoices.retrieve.mockResolvedValue(
      invoice({
        id: 'in_dispute',
        parent: {
          type: 'subscription_details',
          subscription_details: { subscription: 'sub_dispute' },
        },
      }),
    )
    stripe.subscriptions.cancel.mockResolvedValue(
      subscription({ id: 'sub_dispute', status: 'canceled' }),
    )

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith('sub_dispute')
    expect(fake.updates[0]!.patch).toMatchObject({
      stripe_subscription_id: null,
      subscription_tier: 'free',
      subscription_status: 'canceled',
    })
  })

  it('cancels the subscription on radar.early_fraud_warning.created', async () => {
    const event = makeEvent(
      'radar.early_fraud_warning.created',
      {
        id: 'issfr_1',
        object: 'radar.early_fraud_warning',
        charge: 'ch_efw',
        payment_intent: 'pi_efw',
        fraud_type: 'card_never_received',
        actionable: true,
      },
      'evt_efw',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-efw', stripe_customer_id: 'cus_efw', stripe_subscription_id: 'sub_efw' }],
    })
    const stripe = buildMockStripe(event)
    stripe.invoicePayments.list.mockReturnValue(asyncIterableOf([{ invoice: 'in_efw' }]))
    stripe.invoices.retrieve.mockResolvedValue(
      invoice({
        id: 'in_efw',
        customer: 'cus_efw',
        parent: {
          type: 'subscription_details',
          subscription_details: { subscription: 'sub_efw' },
        },
      }),
    )
    stripe.subscriptions.cancel.mockResolvedValue(
      subscription({ id: 'sub_efw', status: 'canceled', customer: 'cus_efw' }),
    )

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith('sub_efw')
    expect(fake.updates[0]!.filters).toEqual({ id: 'user-efw' })
  })

  it('falls back to marking the profile canceled when cancel reports resource_missing', async () => {
    const event = makeEvent(
      'charge.dispute.created',
      {
        id: 'dp_missing',
        object: 'dispute',
        charge: 'ch_missing',
        payment_intent: 'pi_missing',
        amount: 900,
        reason: 'fraudulent',
        status: 'needs_response',
      },
      'evt_dispute_missing',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-missing', stripe_customer_id: 'cus_missing', stripe_subscription_id: 'sub_missing' }],
    })
    const stripe = buildMockStripe(event)
    stripe.invoicePayments.list.mockReturnValue(asyncIterableOf([{ invoice: 'in_missing' }]))
    stripe.invoices.retrieve.mockResolvedValue(
      invoice({
        id: 'in_missing',
        customer: 'cus_missing',
        parent: {
          type: 'subscription_details',
          subscription_details: { subscription: 'sub_missing' },
        },
      }),
    )
    stripe.subscriptions.cancel.mockRejectedValue(
      Object.assign(new Error('No such subscription'), { code: 'resource_missing' }),
    )

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
    expect(fake.updates).toEqual([
      {
        patch: {
          subscription_tier: 'free',
          subscription_status: 'canceled',
          stripe_subscription_id: null,
        },
        filters: { id: 'user-missing' },
      },
    ])
    expect(fake.inserts).toEqual([{ id: 'evt_dispute_missing' }])
  })

  it('returns 500 and does not record the event when a profile update fails', async () => {
    const event = makeEvent(
      'customer.subscription.updated',
      subscription({ status: 'active' }),
      'evt_update_fail',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
      updateError: { message: 'write failed' },
    })
    const stripe = buildMockStripe(event)

    const { response, body } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(500)
    expect(body.error).toBe('Webhook processing failed')
    expect(fake.inserts).toHaveLength(0)
  })

  it('returns 500 and does not record the event when Stripe fails during risk handling', async () => {
    const event = makeEvent(
      'charge.dispute.created',
      {
        id: 'dp_fail',
        object: 'dispute',
        charge: 'ch_fail',
        payment_intent: 'pi_fail',
        amount: 900,
        reason: 'fraudulent',
        status: 'needs_response',
      },
      'evt_risk_fail',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-risk', stripe_customer_id: 'cus_123', stripe_subscription_id: 'sub_123' }],
    })
    const stripe = buildMockStripe(event)
    stripe.invoicePayments.list.mockReturnValue(asyncIterableOf([{ invoice: 'in_fail' }]))
    stripe.invoices.retrieve.mockResolvedValue(invoice({ id: 'in_fail' }))
    stripe.subscriptions.cancel.mockRejectedValue(new Error('Stripe unavailable'))

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(500)
    expect(fake.inserts).toHaveLength(0)
  })

  it('treats a duplicate event insert as success', async () => {
    const event = makeEvent(
      'customer.subscription.updated',
      subscription({ status: 'active' }),
      'evt_duplicate_insert',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
      insertError: { message: 'duplicate key', code: '23505' },
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(200)
  })

  it('returns 500 when recording the processed event fails', async () => {
    const event = makeEvent(
      'customer.subscription.updated',
      subscription({ status: 'active' }),
      'evt_insert_fail',
    )
    const fake = buildFakeSupabase({
      profiles: [{ id: 'user-1', stripe_customer_id: 'cus_123' }],
      insertError: { message: 'insert failed', code: '500' },
    })
    const stripe = buildMockStripe(event)

    const { response } = await runWebhook(event, fake, stripe)

    expect(response.status).toBe(500)
  })
})
