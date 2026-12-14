import { describe, expect, it } from 'vitest'
import { countCash } from './cash'

describe('countCash', () => {
  it('adds up notes and coins by denomination', () => {
    expect(countCash({ 500: 3, 200: 1, 100: 2, 10: 4, 5: 2, 1: 3 })).toEqual({
      notes: 10,
      coins: 5,
      amount: 1500 + 200 + 200 + 40 + 10 + 3,
    })
  })

  it('returns zero for an empty count', () => {
    expect(countCash({})).toEqual({ notes: 0, coins: 0, amount: 0 })
  })
})
