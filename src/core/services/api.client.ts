import type { Item, Purchase, Sale, StockReturn } from '@/core/types'

import type { DayPass } from './storage.service'

/**
 * HTTP client for the BookDistributionApi backend.
 * Every request carries the day pass (from today's PIN) as "Authorization: Bearer <pass>".
 */

/** Leave empty when the API serves this app (same address); set VITE_API_BASE to call another host. */
const BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '') + '/api'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export const errorMessage = (e: unknown): string =>
  e instanceof Error ? e.message : 'Something went wrong. Please try again.'

let getToken = (): string => ''
let onUnauthorized = (): void => {}

export function configureApi(options: { getToken: () => string; onUnauthorized: () => void }): void {
  getToken = options.getToken
  onUnauthorized = options.onUnauthorized
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError("Can't reach the server. Check your internet connection.", 0)
  }

  if (res.status === 401) onUnauthorized()
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const data = (await res.json()) as { error?: string; title?: string }
      message = data.error ?? data.title ?? message
    } catch {
      // body was not JSON
    }
    throw new ApiError(message, res.status)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

/** Admin-only change (multipart upload or delete): needs the admin password. */
async function adminRequest<T>(method: 'PUT' | 'DELETE', path: string, password: string, body?: FormData): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'X-Admin-Password': password },
      body,
    })
  } catch {
    throw new ApiError("Can't reach the server. Check your internet connection.", 0)
  }
  if (res.status === 401) onUnauthorized()
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      message = ((await res.json()) as { error?: string }).error ?? message
    } catch {
      // body was not JSON
    }
    throw new ApiError(message, res.status)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

/** Downloads a protected image (e.g. the payment QR) as a local object URL. */
async function getImageUrl(path: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${getToken()}` } })
  } catch {
    throw new ApiError("Can't reach the server. Check your internet connection.", 0)
  }
  if (res.status === 401) onUnauthorized()
  if (!res.ok) throw new ApiError(`Image not available (${res.status})`, res.status)
  return URL.createObjectURL(await res.blob())
}

/** Admin: the current payment QR (null if none), without needing a day pass. */
async function adminQrImage(password: string): Promise<{ url: string; label: string; updatedAt: number } | null> {
  let res: Response
  try {
    res = await fetch(`${BASE}/auth/admin/payment-qr`, { headers: { 'X-Admin-Password': password } })
  } catch {
    throw new ApiError("Can't reach the server. Check your internet connection.", 0)
  }
  if (res.status === 404) return null
  if (!res.ok) throw new ApiError(`Couldn't load the QR (${res.status})`, res.status)
  return {
    url: URL.createObjectURL(await res.blob()),
    label: decodeURIComponent(res.headers.get('X-Qr-Label') ?? ''),
    updatedAt: Number(res.headers.get('X-Qr-Updated-At') ?? 0),
  }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
  imageUrl: getImageUrl,
  adminPut: <T>(path: string, password: string, body: FormData) => adminRequest<T>('PUT', path, password, body),
  adminDelete: (path: string, password: string) => adminRequest<void>('DELETE', path, password),
  adminQrImage,
}

/** Why a PIN or admin password was not accepted. */
export type AuthFailure = 'wrong' | 'locked' | 'offline'

async function postAuth<T>(path: string, body: unknown): Promise<T | AuthFailure> {
  try {
    const res = await fetch(`${BASE}/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) return (await res.json()) as T
    return res.status === 429 ? 'locked' : 'wrong'
  } catch {
    return 'offline'
  }
}

/** Today's PIN → a day pass valid until the next daily reset. */
export const login = (pin: string) => postAuth<DayPass>('login', { pin })

export interface DayPin {
  date: string
  pin: string
  validFrom: number
  validUntil: number
}

/** Admin only: today's and tomorrow's PIN. */
export const fetchDailyPins = (password: string) =>
  postAuth<{ today: DayPin; tomorrow: DayPin }>('admin/pins', { password })

// ---------- shapes the API returns ----------
export interface DayDto {
  date: string
  counts: Record<number, number>
  gpayReceived: number | null
}

/** The payment QR without its image; updatedAt changes on every upload. */
export interface PaymentQrInfo {
  label: string
  updatedAt: number
}

export interface Snapshot {
  items: Item[]
  purchases: Purchase[]
  sales: Sale[]
  /** Missing only while an older API version is still deployed. */
  returns?: StockReturn[]
  days: DayDto[]
  paymentQr?: PaymentQrInfo | null
}
