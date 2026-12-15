import type { Item, PriceType, Purchase, Sale, SalesSummary, StockLine, StockReturn } from '@/core/types'

const round2 = (n: number) => Math.round(n * 100) / 100

/** Automatic amount: quantity × price. */
export const lineTotal = (qty: number, unitPrice: number): number => round2((qty || 0) * (unitPrice || 0))

/** Price of an item for the chosen price type (falls back to regular if it can't be sponsored). */
export const priceFor = (item: Item, type: PriceType): number =>
  type === 'Sponsored' && item.sponsoredPrice != null ? item.sponsoredPrice : item.price

/** Type of a purchase; entries saved before purchases had a type count as Regular. */
export const purchaseType = (p: Purchase): PriceType => p.priceType ?? 'Regular'

export function buildStockLines(
  items: Item[],
  purchases: Purchase[],
  sales: Sale[],
  returns: StockReturn[] = [],
): StockLine[] {
  const empty = () => ({ bought: 0, sold: 0, returned: 0 })
  const acc = new Map(items.map((item) => [item.id, { Regular: empty(), Sponsored: empty(), item }]))
  for (const p of purchases) {
    const a = acc.get(p.itemId)
    if (a) a[purchaseType(p)].bought += p.qty
  }
  for (const s of sales) {
    const a = acc.get(s.itemId)
    if (a) a[s.priceType].sold += s.qty
  }
  for (const r of returns) {
    const a = acc.get(r.itemId)
    if (a) a[r.priceType].returned += r.qty
  }
  const withStock = (t: { bought: number; sold: number; returned: number }) => ({
    ...t,
    stock: t.bought - t.sold - t.returned,
  })
  return [...acc.values()]
    .map(({ item, Regular, Sponsored }) => {
      const regular = withStock(Regular)
      const sponsored = withStock(Sponsored)
      return {
        item,
        regular,
        sponsored,
        bought: regular.bought + sponsored.bought,
        sold: regular.sold + sponsored.sold,
        returned: regular.returned + sponsored.returned,
        stock: regular.stock + sponsored.stock,
      }
    })
    .sort((a, b) => a.item.name.localeCompare(b.item.name))
}

/** "20 in stock", or "20 regular · 10 sponsored" for items that can be sponsored. */
export const stockLabel = (line: StockLine): string =>
  line.item.sponsoredPrice != null || line.sponsored.bought > 0
    ? `${line.regular.stock} regular · ${line.sponsored.stock} sponsored`
    : `${line.stock} in stock`

/** Stock of one type in a line. */
export const stockOfType = (line: StockLine | undefined, type: PriceType): number =>
  line ? (type === 'Sponsored' ? line.sponsored.stock : line.regular.stock) : 0

/** Pieces of one type available for an item, optionally ignoring the sale or return being edited. */
export function availableQty(
  itemId: string,
  type: PriceType,
  purchases: Purchase[],
  sales: Sale[],
  exceptSaleId?: string,
  returns: StockReturn[] = [],
  exceptReturnId?: string,
): number {
  let qty = 0
  for (const p of purchases) if (p.itemId === itemId && purchaseType(p) === type) qty += p.qty
  for (const s of sales) if (s.itemId === itemId && s.priceType === type && s.id !== exceptSaleId) qty -= s.qty
  for (const r of returns) if (r.itemId === itemId && r.priceType === type && r.id !== exceptReturnId) qty -= r.qty
  return qty
}

const emptySummary = (): SalesSummary => ({ count: 0, qty: 0, revenue: 0, cash: 0, gpay: 0, sponsoredQty: 0 })

function addSale(sum: SalesSummary, s: Sale): void {
  const amount = lineTotal(s.qty, s.unitPrice)
  sum.count++
  sum.qty += s.qty
  sum.revenue = round2(sum.revenue + amount)
  if (s.paymentMode === 'GPay') sum.gpay = round2(sum.gpay + amount)
  else sum.cash = round2(sum.cash + amount)
  if (s.priceType === 'Sponsored') sum.sponsoredQty += s.qty
}

export function summarizeSales(sales: Sale[]): SalesSummary {
  const sum = emptySummary()
  for (const s of sales) addSale(sum, s)
  return sum
}

export function groupSalesByItem(
  sales: Sale[],
  itemsById: Map<string, Item>,
): Array<SalesSummary & { itemId: string; name: string }> {
  const groups = new Map<string, SalesSummary & { itemId: string; name: string }>()
  for (const s of sales) {
    let g = groups.get(s.itemId)
    if (!g) {
      g = { ...emptySummary(), itemId: s.itemId, name: itemsById.get(s.itemId)?.name ?? 'Unknown item' }
      groups.set(s.itemId, g)
    }
    addSale(g, s)
  }
  return [...groups.values()].sort((a, b) => b.revenue - a.revenue)
}

/** Label used for entries saved before the Person field existed. */
export const NO_PERSON = 'Not set'

export const personOf = (entry: { person?: string }): string => entry.person?.trim() || NO_PERSON

export function groupSalesByPerson(sales: Sale[]): Array<SalesSummary & { person: string }> {
  const groups = new Map<string, SalesSummary & { person: string }>()
  for (const s of sales) {
    const person = personOf(s)
    let g = groups.get(person.toLowerCase())
    if (!g) {
      g = { ...emptySummary(), person }
      groups.set(person.toLowerCase(), g)
    }
    addSale(g, s)
  }
  return [...groups.values()].sort((a, b) => b.revenue - a.revenue)
}

export function groupSalesByDay(sales: Sale[]): Array<{ date: string; cash: number; gpay: number; total: number }> {
  const days = new Map<string, { date: string; cash: number; gpay: number; total: number }>()
  for (const s of sales) {
    let d = days.get(s.date)
    if (!d) {
      d = { date: s.date, cash: 0, gpay: 0, total: 0 }
      days.set(s.date, d)
    }
    const amount = lineTotal(s.qty, s.unitPrice)
    if (s.paymentMode === 'GPay') d.gpay += amount
    else d.cash += amount
    d.total += amount
  }
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date))
}
