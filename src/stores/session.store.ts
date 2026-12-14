import { defineStore } from 'pinia'
import { ref } from 'vue'
import { SYNC_INTERVAL_MS } from '@/core/constants'
import { api, configureApi, errorMessage, verifyPin, type PinCheck, type Snapshot } from '@/core/services/api.client'
import { loadPin, savePin } from '@/core/services/storage.service'
import { useCashStore } from './cash.store'
import { useItemsStore } from './items.store'
import { usePurchasesStore } from './purchases.store'
import { useSalesStore } from './sales.store'

export type SessionStatus = 'locked' | 'loading' | 'ready' | 'error'

/**
 * Group PIN and data sync. The PIN is asked once per device; after that the app loads
 * everything from the server and reloads it regularly so members see each other's entries.
 */
export const useSessionStore = defineStore('session', () => {
  const pin = ref(loadPin())
  const status = ref<SessionStatus>(pin.value ? 'loading' : 'locked')
  const message = ref('')
  const online = ref(true)
  const lastSync = ref<number | null>(null)

  let timer: ReturnType<typeof setInterval> | undefined

  configureApi({
    getPin: () => pin.value,
    onUnauthorized: () => lock('The group PIN has changed. Enter the new PIN.'),
  })

  async function refresh(): Promise<void> {
    if (!pin.value) return
    try {
      const snap = await api.get<Snapshot>('/snapshot')
      useItemsStore().setAll(snap.items)
      usePurchasesStore().setAll(snap.purchases)
      useSalesStore().setAll(snap.sales)
      useCashStore().setAllDays(snap.days)
      online.value = true
      lastSync.value = Date.now()
      status.value = 'ready'
      message.value = ''
    } catch (e) {
      online.value = false
      if (status.value === 'loading') {
        status.value = 'error'
        message.value = errorMessage(e)
      }
    }
  }

  const onVisible = (): void => {
    if (document.visibilityState === 'visible') void refresh()
  }

  function startSync(): void {
    stopSync()
    timer = setInterval(() => void refresh(), SYNC_INTERVAL_MS)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
  }

  function stopSync(): void {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onVisible)
  }

  /** Called once when the app opens. */
  async function start(): Promise<void> {
    if (!pin.value) return
    status.value = 'loading'
    await refresh()
    startSync()
  }

  async function unlock(candidate: string): Promise<PinCheck> {
    const result = await verifyPin(candidate.trim())
    if (result !== 'ok') return result
    pin.value = candidate.trim()
    savePin(pin.value)
    await start()
    return 'ok'
  }

  /** Forgets the PIN on this device. */
  function lock(reason = ''): void {
    stopSync()
    pin.value = ''
    savePin(null)
    status.value = 'locked'
    message.value = reason
  }

  return { status, message, online, lastSync, start, refresh, unlock, lock }
})
