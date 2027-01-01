import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockGetAuthenticatedUser = vi.fn()
const mockGetStripe = vi.fn()
const mockCreateAdminClient = vi.fn()

vi.mock('@/lib/api-auth', () => ({
  getAuthenticatedUser: mockGetAuthenticatedUser,
}))

vi.mock('@/lib/stripe', () => ({
  getStripe: mockGetStripe,
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: mockCreateAdminClient,
}))

let consoleErrorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.resetModules()
  vi.restoreAllMocks()
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://supabase.test'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test'
})

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL
  delete process.env.SUPABASE_SERVICE_ROLE_KEY
  consoleErrorSpy.mockRestore()
})

function buildSupabase(profileResult: {
  data: { stripe_subscription_id?: string | null } | null
  error?: { message: string } | null
}) {
  const single = vi.fn().mockResolvedValue({
    data: profileResult.data,
    error: profileResult.error ?? null,
  })
  const eq = vi.fn().mockReturnValue({ single })
  const select = vi.fn().mockReturnValue({ eq })
  const from = vi.fn().mockReturnValue({ select })
  return { from, select, eq, single }
}

function buildAuthContext(profileResult: {
  data: { stripe_subscription_id?: string | null } | null
  error?: { message: string } | null
}) {
  const supabase = buildSupabase(profileResult)
  mockGetAuthenticatedUser.mockResolvedValue({
    supabase,
    user: { id: 'user-1', email: 'test@example.com', email_confirmed_at: '2026-01-01T00:00:00Z' },
    error: null,
    status: null,
  })
  return supabase
}

function buildAdminClient(deleteError: { message: string } | null = null) {
  const deleteUser = vi.fn().mockResolvedValue({ error: deleteError })
  mockCreateAdminClient.mockReturnValue({ auth: { admin: { deleteUser } } })
  return { deleteUser }
}

function makeRequest() {
  return new Request('https://example.com/api/auth/delete-account', { method: 'POST' })
}

describe('Delete account endpoint', () => {
  it('returns the auth error when user is not authenticated', async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      supabase: buildSupabase({ data: null }),
      user: null,
      error: 'Unauthorized',
      status: 401,
    })
    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(401)
  })

  it('cancels an active subscription before deleting the user', async () => {
    buildAuthContext({ data: { stripe_subscription_id: 'sub_active' } })
    const admin = buildAdminClient()
    const stripe = {
      subscriptions: {
        retrieve: vi.fn().mockResolvedValue({ id: 'sub_active', status: 'active' }),
        cancel: vi.fn().mockResolvedValue({ id: 'sub_active', status: 'canceled' }),
      },
    }
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.success).toBe(true)
    expect(stripe.subscriptions.retrieve).toHaveBeenCalledWith('sub_active')
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith('sub_active')
    expect(admin.deleteUser).toHaveBeenCalledWith('user-1')
  })

  it('skips cancel when the subscription is already canceled', async () => {
    buildAuthContext({ data: { stripe_subscription_id: 'sub_canceled' } })
    const admin = buildAdminClient()
    const stripe = {
      subscriptions: {
        retrieve: vi.fn().mockResolvedValue({ id: 'sub_canceled', status: 'canceled' }),
        cancel: vi.fn(),
      },
    }
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(200)
    expect(stripe.subscriptions.cancel).not.toHaveBeenCalled()
    expect(admin.deleteUser).toHaveBeenCalledWith('user-1')
  })

  it('still deletes the user when Stripe reports resource_missing', async () => {
    buildAuthContext({ data: { stripe_subscription_id: 'sub_gone' } })
    const admin = buildAdminClient()
    const stripe = {
      subscriptions: {
        retrieve: vi.fn().mockRejectedValue(
          Object.assign(new Error('No such subscription'), { code: 'resource_missing' }),
        ),
        cancel: vi.fn(),
      },
    }
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(200)
    expect(admin.deleteUser).toHaveBeenCalledWith('user-1')
  })

  it('returns 500 and keeps the user when Stripe cancellation fails', async () => {
    buildAuthContext({ data: { stripe_subscription_id: 'sub_active' } })
    const admin = buildAdminClient()
    const stripe = {
      subscriptions: {
        retrieve: vi.fn().mockResolvedValue({ id: 'sub_active', status: 'active' }),
        cancel: vi.fn().mockRejectedValue(new Error('Stripe unavailable')),
      },
    }
    mockGetStripe.mockReturnValue(stripe)

    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
    expect(admin.deleteUser).not.toHaveBeenCalled()
  })

  it('deletes the user without calling Stripe when no subscription is stored', async () => {
    buildAuthContext({ data: { stripe_subscription_id: null } })
    const admin = buildAdminClient()

    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(200)
    expect(mockGetStripe).not.toHaveBeenCalled()
    expect(admin.deleteUser).toHaveBeenCalledWith('user-1')
  })

  it('returns 500 when the profile lookup fails', async () => {
    buildAuthContext({ data: null, error: { message: 'db offline' } })
    const admin = buildAdminClient()

    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)

    expect(response.status).toBe(500)
    expect(admin.deleteUser).not.toHaveBeenCalled()
  })

  it('returns 500 when deleting the auth user fails', async () => {
    buildAuthContext({ data: { stripe_subscription_id: null } })
    buildAdminClient({ message: 'delete failed' })

    const { POST } = await import('../auth/delete-account/route')
    const response = await POST(makeRequest() as any)
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body.error).toBe('delete failed')
  })
})
