import { CURRENCY } from '@/core/constants'

const moneyFmt = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  // prices are always whole rupees
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})
const numberFmt = new Intl.NumberFormat(CURRENCY.locale)

export const formatMoney = (n: number): string => moneyFmt.format(Number.isFinite(n) ? n : 0)
export const formatNumber = (n: number): string => numberFmt.format(Number.isFinite(n) ? n : 0)
export const formatPercent = (n: number): string => `${Math.round(Number.isFinite(n) ? n : 0)}%`

/** Case- and space-insensitive key for name matching and search. */
export const normalize = (s: string | null | undefined): string => String(s ?? '').trim().toLowerCase()

/** Today's local date as YYYY-MM-DD (not UTC). */
export function todayISO(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const compactMoneyFmt = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
})
/** Short money for chart axes, e.g. ₹1.5K. */
export const formatMoneyShort = (n: number): string => compactMoneyFmt.format(Number.isFinite(n) ? n : 0)
