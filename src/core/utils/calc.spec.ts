import { describe, expect, it } from 'vitest'
import {
  availableQty,
  buildStockLines,
  groupSalesByDay,
  groupSalesByPerson,
  lineTotal,
  priceFor,
  stockLabel,
  summarizeSales,
} from './calc'
import type { Item, Purchase, Sale, StockReturn } from '@/core/types'

const gita: Item = { id: 'a', name: 'Gita', price: 250, sponsoredPrice: 100, createdAt: 0 }
const set: Item = { id: 'b', name: 'SB set', price: 8500, sponsoredPrice: null, createdAt: 0 }
const purchases: Purchase[] = [
  { id: 'p1', itemId: 'a', qty: 10, priceType: 'Regular', date: '2026-12-01', createdAt: 1 },
  { id: 'p2', itemId: 'a', qty: 10, priceType: 'Regular', date: '2026-12-02', createdAt: 2 },
  { id: 'p3', itemId: 'a', qty: 4, priceType: 'Sponsored', date: '2026-12-02', createdAt: 3 },
]
const sales: Sale[] = [
  { id: 's1', itemId: 'a', qty: 3, priceType: 'Regular', unitPrice: 250, customer: '', person: 'Ram', paymentMode: 'Cash', paymentRef: '', date: '2026-12-03', createdAt: 3 },
  { id: 's2', itemId: 'a', qty: 2, priceType: 'Sponsored', unitPrice: 100, customer: '', person: 'Shyam', paymentMode: 'GPay', paymentRef: '', date: '2026-12-03', createdAt: 4 },
]

const returns: StockReturn[] = [
  { id: 'r1', itemId: 'a', qty: 5, priceType: 'Regular', note: 'Temple store', date: '2026-12-04', createdAt: 5 },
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

  it('builds stock remaining as bought − sold, per type and in total', () => {
    const [line] = buildStockLines([gita], purchases, sales)
    expect(line).toMatchObject({
      bought: 24,
      sold: 5,
      stock: 19,
      regular: { bought: 20, sold: 3, returned: 0, stock: 17 },
      sponsored: { bought: 4, sold: 2, returned: 0, stock: 2 },
    })
  })

  it('returns available quantity per type, ignoring the sale being edited', () => {
    expect(availableQty('a', 'Regular', purchases, sales)).toBe(17)
    expect(availableQty('a', 'Sponsored', purchases, sales)).toBe(2)
    expect(availableQty('a', 'Regular', purchases, sales, 's1')).toBe(20)
    expect(availableQty('a', 'Sponsored', purchases, sales, 's2')).toBe(4)
  })

  it('subtracts copies returned to the supplier from their type', () => {
    const [line] = buildStockLines([gita], purchases, sales, returns)
    expect(line).toMatchObject({ returned: 5, stock: 14, regular: { returned: 5, stock: 12 }, sponsored: { stock: 2 } })
    expect(availableQty('a', 'Regular', purchases, sales, undefined, returns)).toBe(12)
    expect(availableQty('a', 'Regular', purchases, sales, undefined, returns, 'r1')).toBe(17)
  })

  it('labels stock with the split only for sponsorable items', () => {
    const [g, s] = buildStockLines([gita, set], purchases, sales)
    expect(stockLabel(g!)).toBe('17 regular · 2 sponsored')
    expect(stockLabel(s!)).toBe('0 in stock')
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
