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
  /** Regular or sponsored copies; each type has its own stock count. */
  priceType: PriceType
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

/** Unsold copies given back to the supplier or temple; reduces stock of its type. */
export interface StockReturn {
  id: string
  itemId: string
  qty: number
  priceType: PriceType
  /** Optional: returned to whom, or why. */
  note: string
  /** Local date, YYYY-MM-DD */
  date: string
  createdAt: number
}
export type StockReturnInput = Omit<StockReturn, 'id' | 'createdAt'>
export type SaleInput = Omit<Sale, 'id' | 'createdAt'>

export interface Database {
  items: Item[]
  purchases: Purchase[]
  sales: Sale[]
}

/** Bought, sold and remaining pieces of one price type. */
export interface TypeStock {
  bought: number
  sold: number
  /** given back to the supplier or temple */
  returned: number
  /** bought − sold − returned */
  stock: number
}

/** Stock of one item: totals plus the Regular and Sponsored counts they add up from. */
export interface StockLine extends TypeStock {
  item: Item
  regular: TypeStock
  sponsored: TypeStock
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
