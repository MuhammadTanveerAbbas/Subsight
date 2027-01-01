import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockCreateClient = vi.fn()
const mockGetStripe = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: mockCreateClient,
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
})

afterEach(() => {
  delete process.env.NEXT_PUBLIC_APP_URL
  consoleErrorSpy.mockRestore()
})

type UserRecord = { id: string; email: string; email_confirmed_at?: string }

function buildMockSupabase(
  authResult: { data: { user: UserRecord | null } },
  profileResult: {
    data: { stripe_customer_id?: string | null } | null
    error?: { message: string } | null
  } = { data: { stripe_customer_id: 'cus_existing' } },
) {
  const single = vi.fn().mockResolvedValue({
    data: profileResult.data,
    error: profileResult.error ?? null,
  })
  const eq = vi.fn().mockReturnValue({ single })
  const select = vi.fn().mockReturnValue({ eq })
  const from = vi.fn().mockReturnValue({ select })

  return {
    auth: { getUser: vi.fn().mockResolvedValue(authResult) },
    from,
  }
}

function buildMockStripe() {
  return {
    billingPortal: {
      sessions: {
        create: vi.fn().mockResolvedValue({
          url: 'https://billing.stripe.com/session_123',
        }),
      },
    },
  }
}

function verifiedUser(id = 'user-1', email = 'test@example.com'): UserRecord {
  return { id, email, email_confirmed_at: '2026-01-01T00:00:00Z' }
}

function makeRequest() {
  return new Request('https://example.com/api/stripe/portal', { method: 'POST' })
}

describe('Billing portal endpoint', () => {
  it('returns 401 when user is not authenticated', async () => {
    const supabase = buildMockSupabase({ data: { user: null } })
    mockCreateClient.mockResolvedValue(supabase)

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns 403 when email is not verified', async () => {
    const user = { id: 'user-portal-unverified', email: 'u@example.com' }
    const supabase = buildMockSupabase({ data: { user } })
    mockCreateClient.mockResolvedValue(supabase)

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(403)
  })

  it('returns 403 when no billing account exists', async () => {
    const user = verifiedUser('user-no-billing')
    const supabase = buildMockSupabase({ data: { user } }, { data: { stripe_customer_id: null } })
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripe()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(403)
    expect(body.error).toBe('No billing account found')
    expect(stripe.billingPortal.sessions.create).not.toHaveBeenCalled()
  })

  it('returns 200 with the billing portal session url', async () => {
    const user = verifiedUser('user-portal-ok')
    const supabase = buildMockSupabase({ data: { user } }, { data: { stripe_customer_id: 'cus_existing' } })
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripe()
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.url).toBe('https://billing.stripe.com/session_123')
    expect(stripe.billingPortal.sessions.create).toHaveBeenCalledWith({
      customer: 'cus_existing',
      return_url: 'https://example.com/dashboard?tab=billing',
    })
  })

  it('returns 500 when profile lookup fails', async () => {
    const user = verifiedUser('user-portal-db-error')
    const supabase = buildMockSupabase(
      { data: { user } },
      { data: null, error: { message: 'connection failed' } },
    )
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripe())

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
  })

  it('returns 500 when NEXT_PUBLIC_APP_URL is missing', async () => {
    delete process.env.NEXT_PUBLIC_APP_URL
    const user = verifiedUser('user-portal-no-url')
    const supabase = buildMockSupabase({ data: { user } }, { data: { stripe_customer_id: 'cus_x' } })
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripe())

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
  })

  it('returns 500 when portal session creation fails', async () => {
    const user = verifiedUser('user-portal-stripe-error')
    const supabase = buildMockSupabase({ data: { user } }, { data: { stripe_customer_id: 'cus_x' } })
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripe()
    stripe.billingPortal.sessions.create.mockRejectedValue(new Error('Stripe failure'))
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
  })

  it('returns 500 when Stripe returns no portal url', async () => {
    const user = verifiedUser('user-portal-no-url-resp')
    const supabase = buildMockSupabase({ data: { user } }, { data: { stripe_customer_id: 'cus_x' } })
    mockCreateClient.mockResolvedValue(supabase)
    const stripe = buildMockStripe()
    stripe.billingPortal.sessions.create.mockResolvedValue({ url: null })
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../stripe/portal/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
  })

  it('returns 429 after the rate limit is exceeded', async () => {
    const user = verifiedUser('user-portal-ratelimit')
    const supabase = buildMockSupabase({ data: { user } }, { data: { stripe_customer_id: 'cus_rl' } })
    mockCreateClient.mockResolvedValue(supabase)
    mockGetStripe.mockReturnValue(buildMockStripe())

    const { POST } = await import('../stripe/portal/route')
    for (let i = 0; i < 10; i++) {
      const res = await POST(makeRequest() as any)
      expect(res.status).toBe(200)
    }
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(429)
  })
})
