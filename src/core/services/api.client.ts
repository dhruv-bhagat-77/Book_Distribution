import type { Item, Purchase, Sale } from '@/core/types'

/**
 * HTTP client for the BookDistributionApi backend.
 * Every request carries the group PIN in the X-Group-Pin header.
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

let getPin = (): string => ''
let onUnauthorized = (): void => {}

export function configureApi(options: { getPin: () => string; onUnauthorized: () => void }): void {
  getPin = options.getPin
  onUnauthorized = options.onUnauthorized
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Group-Pin': getPin() },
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

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}

export type PinCheck = 'ok' | 'wrong' | 'locked' | 'offline'

/** Checks a PIN without storing it. */
export async function verifyPin(pin: string): Promise<PinCheck> {
  try {
    const res = await fetch(`${BASE}/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    })
    if (res.ok) return 'ok'
    return res.status === 429 ? 'locked' : 'wrong'
  } catch {
    return 'offline'
  }
}

// ---------- shapes the API returns ----------
export interface DayDto {
  date: string
  counts: Record<number, number>
  gpayReceived: number | null
}

export interface Snapshot {
  items: Item[]
  purchases: Purchase[]
  sales: Sale[]
  days: DayDto[]
}
