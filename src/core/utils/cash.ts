import { DENOMINATIONS } from '@/core/constants'

/** Denomination value → number of notes/coins counted. */
export type CashCounts = Record<number, number>

export interface CashTotals {
  notes: number
  coins: number
  amount: number
}

/** Total of a note/coin count: Σ denomination × count. */
export function countCash(counts: CashCounts): CashTotals {
  const totals: CashTotals = { notes: 0, coins: 0, amount: 0 }
  for (const d of DENOMINATIONS) {
    const n = counts[d.value] ?? 0
    if (d.kind === 'Note') totals.notes += n
    else totals.coins += n
    totals.amount += n * d.value
  }
  return totals
}
