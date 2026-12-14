import { DEFAULT_LOW_STOCK, STORAGE_KEYS } from '@/core/constants'

/**
 * Settings kept on this device only (shared data lives on the server, see api.client.ts).
 */

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage unavailable: keep working in memory
  }
}

// ---------- preferences ----------
export interface Prefs {
  sidebarCollapsed: boolean
  lowStockThreshold: number
  /** Member name used last on this device; pre-fills the Person field on sales. */
  lastPerson: string
}

export function loadPrefs(): Prefs {
  return {
    sidebarCollapsed: false,
    lowStockThreshold: DEFAULT_LOW_STOCK,
    lastPerson: '',
    ...read<Partial<Prefs>>(STORAGE_KEYS.prefs),
  }
}

export function savePrefs(prefs: Prefs): void {
  write(STORAGE_KEYS.prefs, prefs)
}

// ---------- group PIN (entered once per device) ----------
export const loadPin = (): string => read<string>(STORAGE_KEYS.pin) ?? ''
export const savePin = (pin: string | null): void => write(STORAGE_KEYS.pin, pin)
