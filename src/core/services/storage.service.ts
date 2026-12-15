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

// ---------- day pass (from today's PIN; the PIN itself is never stored) ----------
export interface DayPass {
  token: string
  /** Unix ms; the daily reset (4:00 AM India time). */
  expiresAt: number
}

/** The saved day pass, possibly expired (the session store checks that and explains it). */
export function loadPass(): DayPass | null {
  write(STORAGE_KEYS.legacyPin, null) // phones no longer keep the PIN
  const pass = read<DayPass>(STORAGE_KEYS.pass)
  return pass?.token && typeof pass.expiresAt === 'number' ? pass : null
}

export const savePass = (pass: DayPass | null): void => write(STORAGE_KEYS.pass, pass)
