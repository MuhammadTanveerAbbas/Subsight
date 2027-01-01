import { describe, it, expect } from 'vitest'
import { safeNextPath } from '../redirect'

describe('safeNextPath', () => {
  it('allows plain relative paths', () => {
    expect(safeNextPath('/dashboard')).toBe('/dashboard')
    expect(safeNextPath('/dashboard?tab=billing')).toBe('/dashboard?tab=billing')
    expect(safeNextPath('/sign-in?next=%2Fdashboard')).toBe('/sign-in?next=%2Fdashboard')
  })

  it('rejects external and protocol-relative URLs', () => {
    expect(safeNextPath('https://evil.example')).toBeNull()
    expect(safeNextPath('//evil.example')).toBeNull()
    expect(safeNextPath('/\\evil.example')).toBeNull()
    expect(safeNextPath('javascript:alert(1)')).toBeNull()
  })

  it('rejects empty or whitespace values', () => {
    expect(safeNextPath(null)).toBeNull()
    expect(safeNextPath(undefined)).toBeNull()
    expect(safeNextPath('')).toBeNull()
    expect(safeNextPath('/dashboard path')).toBeNull()
  })
})
