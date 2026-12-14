import { describe, expect, it } from 'vitest'
import {
  availableQty,
  buildStockLines,
  groupSalesByDay,
  groupSalesByPerson,
  lineTotal,
  priceFor,
  summarizeSales,
} from './calc'
import type { Item, Purchase, Sale } from '@/core/types'

const gita: Item = { id: 'a', name: 'Gita', price: 250, sponsoredPrice: 100, createdAt: 0 }
const set: Item = { id: 'b', name: 'SB set', price: 8500, sponsoredPrice: null, createdAt: 0 }
const purchases: Purchase[] = [
  { id: 'p1', itemId: 'a', qty: 10, date: '2026-12-01', createdAt: 1 },
  { id: 'p2', itemId: 'a', qty: 10, date: '2026-12-02', createdAt: 2 },
]
const sales: Sale[] = [
  { id: 's1', itemId: 'a', qty: 3, priceType: 'Regular', unitPrice: 250, customer: '', person: 'Ram', paymentMode: 'Cash', paymentRef: '', date: '2026-12-03', createdAt: 3 },
  { id: 's2', itemId: 'a', qty: 2, priceType: 'Sponsored', unitPrice: 100, customer: '', person: 'Shyam', paymentMode: 'GPay', paymentRef: '', date: '2026-12-03', createdAt: 4 },
]

describe('calc', () => {
  it('computes line totals as qty × price', () => {
    expect(lineTotal(3, 33.33)).toBe(99.99)
  })

  it('picks the regular or sponsored price', () => {
    expect(priceFor(gita, 'Regular')).toBe(250)
    expect(priceFor(gita, 'Sponsored')).toBe(100)
    expect(priceFor(set, 'Sponsored')).toBe(8500)
  })

  it('builds stock remaining as bought − sold', () => {
    const [line] = buildStockLines([gita], purchases, sales)
    expect(line).toMatchObject({ bought: 20, sold: 5, stock: 15 })
  })

  it('returns available quantity, ignoring the sale being edited', () => {
    expect(availableQty('a', purchases, sales)).toBe(15)
    expect(availableQty('a', purchases, sales, 's1')).toBe(18)
  })

  it('splits revenue by payment mode and counts sponsored pieces', () => {
    expect(summarizeSales(sales)).toEqual({ count: 2, qty: 5, revenue: 950, cash: 750, gpay: 200, sponsoredQty: 2 })
  })

  it('groups sales per day', () => {
    expect(groupSalesByDay(sales)).toEqual([{ date: '2026-12-03', cash: 750, gpay: 200, total: 950 }])
  })

  it('groups sales per person', () => {
    expect(groupSalesByPerson(sales).map((g) => [g.person, g.revenue])).toEqual([
      ['Ram', 750],
      ['Shyam', 200],
    ])
  })
})
