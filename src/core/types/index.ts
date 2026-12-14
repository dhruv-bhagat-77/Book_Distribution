/** Payment modes accepted for a sale. */
export type PaymentMode = 'Cash' | 'GPay'

/** Regular price, or the lower price for a sponsored book. */
export type PriceType = 'Regular' | 'Sponsored'

export interface Item {
  id: string
  name: string
  /** Regular selling price */
  price: number
  /** Price when the book is sponsored; null if this item is never sponsored */
  sponsoredPrice: number | null
  createdAt: number
}

/** Stock received. No price: only the quantity matters. */
export interface Purchase {
  id: string
  itemId: string
  qty: number
  /** Local date, YYYY-MM-DD */
  date: string
  createdAt: number
}

export interface Sale {
  id: string
  itemId: string
  qty: number
  priceType: PriceType
  unitPrice: number
  customer: string
  /** Member who made the sale */
  person: string
  paymentMode: PaymentMode
  /** UPI / GPay transaction reference, empty for cash */
  paymentRef: string
  /** Local date, YYYY-MM-DD */
  date: string
  createdAt: number
}

export type ItemInput = Pick<Item, 'name' | 'price' | 'sponsoredPrice'>
export type PurchaseInput = Omit<Purchase, 'id' | 'createdAt'>
export type SaleInput = Omit<Sale, 'id' | 'createdAt'>

export interface Database {
  items: Item[]
  purchases: Purchase[]
  sales: Sale[]
}

export interface StockLine {
  item: Item
  bought: number
  sold: number
  /** bought − sold */
  stock: number
}

export interface SalesSummary {
  count: number
  qty: number
  revenue: number
  cash: number
  gpay: number
  /** pieces sold at the sponsored price */
  sponsoredQty: number
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }
