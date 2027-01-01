import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockCreateClient = vi.fn()
const mockCreateServiceClient = vi.fn()
const mockGetStripe = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: mockCreateClient,
}))

vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: mockCreateServiceClient,
}))

vi.mock('@/lib/stripe', () => ({
  getStripe: mockGetStripe,
}))

let consoleErrorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.resetModules()
  vi.restoreAllMocks()
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  process.env.NEXT_PUBLIC_APP_URL = 'https://example.com'
  process.env.STRIPE_PRICE_ID = 'price_test123'
})

afterEach(() => {
  delete process.env.NEXT_PUBLIC_APP_URL
  delete process.env.STRIPE_PRICE_ID
  consoleErrorSpy.mockRestore()
})

type UserRecord = { id: string; email: string; email_confirmed_at?: string }

function buildMockSupabase(
  authResult: { data: { user: UserRecord | null } },
  profileResult: {
    data: {
      stripe_customer_id?: string | null
      subscription_tier?: string | null
      subscription_status?: string | null
    } | null
    error?: { message: string } | null
  } = { data: { stripe_customer_id: null, subscription_tier: 'free', subscription_status: 'inactive' } },
) {
  const single = vi.fn().mockResolvedValue({
    data: profileResult.data,
    error: profileResult.error ?? null,
  })
  const eq = vi.fn().mockReturnValue({ single })
  const select = vi.fn().mockReturnValue({ eq })
  const from = vi.fn().mockReturnValue({ select })

  return {
    auth: {
      getUser: vi.fn().mockResolvedValue(authResult),
    },
    from,
    query: { select, eq, single },
  }
}

function buildMockServiceClient(
  updateError: { message: string } | null = null,
) {
  const eq = vi.fn().mockResolvedValue({ error: updateError })
  const update = vi.fn().mockReturnValue({ eq })
  const from = vi.fn().mockReturnValue({ update })
  return { from, update, eq }
}

function buildMockStripeInstance() {
  return {
    customers: {
      create: vi.fn().mockResolvedValue({ id: 'cus_new123' }),
    },
    checkout: {
      sessions: {
        create: vi.fn().mockResolvedValue({
          url: 'https://checkout.stripe.com/session_123',
        }),
      },
    },
  }
}

function verifiedUser(id = 'user-1', email = 'test@example.com'): UserRecord {
  return { id, email, email_confirmed_at: '2026-01-01T00:00:00Z' }
}

function makeRequest() {
  return new Request('https://example.com/api/stripe/checkout', { method: 'POST' })
}

describe('Checkout endpoint', () => {
  it('returns 401 when user is not authenticated', async () => {
    const supabase = buildMockSupabase({ data: { user: null } })
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripeInstance())

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
    expect(mockGetStripe).not.toHaveBeenCalled()
  })

  it('returns 403 when email is not verified', async () => {
    const user = { id: 'user-unverified', email: 'u@example.com' }
    const supabase = buildMockSupabase({ data: { user } })
    mockCreateClient.mockResolvedValue(supabase)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(403)
    expect(body.error).toBe('Email verification required')
  })

  it('returns 409 for an active Pro subscriber', async () => {
    const user = verifiedUser('user-pro')
    const supabase = buildMockSupabase(
      { data: { user } },
      {
        data: {
          stripe_customer_id: 'cus_pro',
          subscription_tier: 'pro',
          subscription_status: 'active',
        },
      },
    )
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripeInstance()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(409)
    expect(body.error).toContain('active Pro subscription')
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled()
  })

  it('returns 409 for a trialing Pro subscriber', async () => {
    const user = verifiedUser('user-trial')
    const supabase = buildMockSupabase(
      { data: { user } },
      {
        data: {
          stripe_customer_id: 'cus_trial',
          subscription_tier: 'pro',
          subscription_status: 'trialing',
        },
      },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripeInstance())

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(409)
  })

  it('allows checkout for a canceled former Pro user', async () => {
    const user = verifiedUser('user-former-pro')
    const supabase = buildMockSupabase(
      { data: { user } },
      {
        data: {
          stripe_customer_id: 'cus_former',
          subscription_tier: 'free',
          subscription_status: 'canceled',
        },
      },
    )
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripeInstance()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(200)
    expect(stripe.checkout.sessions.create).toHaveBeenCalled()
  })

  it('creates checkout session with new customer and trial', async () => {
    const user = verifiedUser('user-new', 'new@example.com')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: null, subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    const service = buildMockServiceClient()
    mockCreateClient.mockResolvedValue(supabase)
    mockCreateServiceClient.mockReturnValue(service)
    const stripe = buildMockStripeInstance()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.url).toBe('https://checkout.stripe.com/session_123')
    expect(stripe.customers.create).toHaveBeenCalledWith({
      email: 'new@example.com',
      metadata: { supabase_user_id: 'user-new' },
    })
    expect(service.update).toHaveBeenCalledWith({ stripe_customer_id: 'cus_new123' })
    expect(service.eq).toHaveBeenCalledWith('id', 'user-new')
    expect(stripe.checkout.sessions.create).toHaveBeenCalledWith({
      customer: 'cus_new123',
      mode: 'subscription',
      line_items: [{ price: 'price_test123', quantity: 1 }],
      client_reference_id: 'user-new',
      subscription_data: {
        trial_period_days: 7,
        metadata: { user_id: 'user-new' },
      },
      metadata: { user_id: 'user-new' },
      integration_identifier: expect.stringMatching(/^subsight_checkout_[a-z]{8}$/),
      success_url: 'https://example.com/dashboard?tab=billing&checkout=success',
      cancel_url: 'https://example.com/dashboard?tab=billing&checkout=canceled',
    })
  })

  it('creates checkout session with existing customer without creating a new one', async () => {
    const user = verifiedUser('user-existing', 'existing@example.com')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: 'cus_existing', subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripeInstance()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.url).toBe('https://checkout.stripe.com/session_123')
    expect(stripe.customers.create).not.toHaveBeenCalled()
    expect(mockCreateServiceClient).not.toHaveBeenCalled()
    expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: 'cus_existing',
        mode: 'subscription',
        line_items: [{ price: 'price_test123', quantity: 1 }],
        subscription_data: expect.objectContaining({ trial_period_days: 7 }),
      }),
    )
  })

  it('returns 500 when saving the new Stripe customer fails', async () => {
    const user = verifiedUser('user-save-fail')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: null, subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockCreateServiceClient.mockReturnValue(
      buildMockServiceClient({ message: 'database unavailable' }),
    )
    const stripe = buildMockStripeInstance()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body.error).toBe('Failed to create checkout session')
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled()
  })

  it('returns 500 when service role credentials are missing for a new customer', async () => {
    const user = verifiedUser('user-no-service')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: null, subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockCreateServiceClient.mockReturnValue(null)
    const stripe = buildMockStripeInstance()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled()
  })

  it('returns 500 when Stripe session creation fails', async () => {
    const user = verifiedUser('user-fail')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: 'cus_fail', subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripeInstance()
    stripe.checkout.sessions.create.mockRejectedValue(new Error('Stripe API error'))
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body.error).toBe('Failed to create checkout session')
  })

  it('returns 500 when Stripe does not return a checkout URL', async () => {
    const user = verifiedUser('user-no-url')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: 'cus_no_url', subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripeInstance()
    stripe.checkout.sessions.create.mockResolvedValue({ url: null })
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
  })

  it('returns 500 when NEXT_PUBLIC_APP_URL is not set', async () => {
    delete process.env.NEXT_PUBLIC_APP_URL
    const user = verifiedUser('user-no-url-env')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: 'cus_nourl', subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripeInstance())

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body.error).toBe('Failed to create checkout session')
  })

  it('returns 500 when NEXT_PUBLIC_APP_URL has an unsupported protocol', async () => {
    process.env.NEXT_PUBLIC_APP_URL = 'javascript:alert(1)'
    const user = verifiedUser('user-bad-url')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: 'cus_badurl', subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripeInstance())

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
  })

  it('returns 500 when STRIPE_PRICE_ID is not set', async () => {
    delete process.env.STRIPE_PRICE_ID
    const user = verifiedUser('user-no-price')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: 'cus_noprice', subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripeInstance())

    const { POST } = await import('../stripe/checkout/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
  })

  it('returns 429 after the rate limit is exceeded', async () => {
    const user = verifiedUser('user-ratelimit')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: { stripe_customer_id: 'cus_rl', subscription_tier: 'free', subscription_status: 'inactive' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripeInstance())

    const { POST } = await import('../stripe/checkout/route')
    for (let i = 0; i < 10; i++) {
      const res = await POST(makeRequest() as any)
      expect(res.status).toBe(200)
    }
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(429)
    expect(body.error).toBe('Rate limit exceeded')
  })

  it('rate limit resets after window expires', async () => {
    vi.useFakeTimers()
    try {
      const user = verifiedUser('user-reset')
      const supabase = buildMockSupabase(
        { data: { user } },
        { data: { stripe_customer_id: 'cus_reset', subscription_tier: 'free', subscription_status: 'inactive' } },
      )
      mockCreateClient.mockResolvedValue(supabase)
      mockGetStripe.mockReturnValue(buildMockStripeInstance())

      const { POST } = await import('../stripe/checkout/route')
      for (let i = 0; i < 10; i++) {
        await POST(makeRequest() as any)
      }
      let response = await POST(makeRequest() as any)
      expect(response.status).toBe(429)

      vi.advanceTimersByTime(60001)

      response = await POST(makeRequest() as any)
      expect(response.status).toBe(200)
    } finally {
      vi.useRealTimers()
    }
  })
})
