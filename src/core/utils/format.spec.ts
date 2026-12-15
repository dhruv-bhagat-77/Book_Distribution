import { describe, expect, it } from 'vitest'
import { formatMoney } from './format'

describe('format', () => {
  it('shows money as whole rupees with Indian grouping', () => {
    expect(formatMoney(250)).toBe('₹250')
    expect(formatMoney(8500)).toBe('₹8,500')
    expect(formatMoney(150000)).toBe('₹1,50,000')
  })
})
