import { describe, it, expect } from 'vitest'
import {
  PRO_ENTITLED_STATUSES,
  PRO_PRICE_LABEL,
  PRO_TRIAL_DAYS,
  formatBillingDate,
  isProStatus,
  isProTier,
  subscriptionStatusLabel,
} from '../billing'

describe('billing helpers', () => {
  it('exposes the $9/month plan with a 7 day trial', () => {
    expect(PRO_PRICE_LABEL).toBe('$9')
    expect(PRO_TRIAL_DAYS).toBe(7)
  })

  it('treats active, trialing and past_due as entitled', () => {
    for (const status of PRO_ENTITLED_STATUSES) {
      expect(isProStatus(status)).toBe(true)
    }
    for (const status of ['canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused', 'inactive', '', null, undefined]) {
      expect(isProStatus(status)).toBe(false)
    }
  })

  it('only recognizes the pro tier', () => {
    expect(isProTier('pro')).toBe(true)
    expect(isProTier('free')).toBe(false)
    expect(isProTier(null)).toBe(false)
    expect(isProTier(undefined)).toBe(false)
  })

  it('maps statuses to readable labels', () => {
    expect(subscriptionStatusLabel('active')).toBe('Active')
    expect(subscriptionStatusLabel('trialing')).toBe('Free trial')
    expect(subscriptionStatusLabel('past_due')).toBe('Payment past due')
    expect(subscriptionStatusLabel('canceled')).toBe('Canceled')
    expect(subscriptionStatusLabel('unpaid')).toBe('Unpaid')
    expect(subscriptionStatusLabel('incomplete')).toBe('Incomplete')
    expect(subscriptionStatusLabel('incomplete_expired')).toBe('Expired')
    expect(subscriptionStatusLabel('paused')).toBe('Paused')
    expect(subscriptionStatusLabel('inactive')).toBe('Free')
    expect(subscriptionStatusLabel(null)).toBe('Free')
    expect(subscriptionStatusLabel(undefined)).toBe('Free')
  })

  it('formats ISO dates and rejects invalid values', () => {
    expect(formatBillingDate(null)).toBeNull()
    expect(formatBillingDate(undefined)).toBeNull()
    expect(formatBillingDate('not-a-date')).toBeNull()
    expect(formatBillingDate('2026-12-31T00:00:00.000Z')).toMatch(/2026/)
  })
})
