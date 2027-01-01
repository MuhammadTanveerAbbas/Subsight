export const PRO_PLAN_NAME = 'Subsight Pro'
export const PRO_PRICE_LABEL = '$9'
export const PRO_TRIAL_DAYS = 7

export const PRO_ENTITLED_STATUSES = ['active', 'trialing', 'past_due'] as const

export function isProStatus(status: string | null | undefined): boolean {
  return status === 'active' || status === 'trialing' || status === 'past_due'
}

export function isProTier(tier: string | null | undefined): boolean {
  return tier === 'pro'
}

export function subscriptionStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'active':
      return 'Active'
    case 'trialing':
      return 'Free trial'
    case 'past_due':
      return 'Payment past due'
    case 'canceled':
      return 'Canceled'
    case 'unpaid':
      return 'Unpaid'
    case 'incomplete':
      return 'Incomplete'
    case 'incomplete_expired':
      return 'Expired'
    case 'paused':
      return 'Paused'
    default:
      return 'Free'
  }
}

export function formatBillingDate(iso: string | null | undefined): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
