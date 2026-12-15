import type { PaymentMode, PriceType } from '@/core/types'

export const APP_NAME = 'Book distribution'

export const PAYMENT_MODES: readonly PaymentMode[] = ['Cash', 'GPay']
export const PAYMENT_FILTERS = ['All', ...PAYMENT_MODES] as const
export type PaymentFilter = (typeof PAYMENT_FILTERS)[number]

export const PRICE_TYPES: readonly PriceType[] = ['Regular', 'Sponsored']

export const DEFAULT_LOW_STOCK = 5

/** Keys for settings kept on this device. Shared data lives on the server. */
export const STORAGE_KEYS = {
  prefs: 'bd.prefs.v1',
  /** Day pass from today's PIN; expires at the daily reset. */
  pass: 'bd.day-pass.v1',
  /** Old fixed group PIN, removed on start. */
  legacyPin: 'bd.group-pin.v1',
} as const

/** How often the app reloads data to show other members' entries. */
export const SYNC_INTERVAL_MS = 15_000

/** Indian currency denominations, largest first. */
export const DENOMINATIONS = [
  { value: 500, kind: 'Note' },
  { value: 200, kind: 'Note' },
  { value: 100, kind: 'Note' },
  { value: 50, kind: 'Note' },
  { value: 20, kind: 'Note' },
  { value: 10, kind: 'Note' },
  { value: 5, kind: 'Coin' },
  { value: 2, kind: 'Coin' },
  { value: 1, kind: 'Coin' },
] as const

export const CURRENCY = { locale: 'en-IN', code: 'INR' } as const
