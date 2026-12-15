import { defineStore } from 'pinia'
import { ref } from 'vue'
import { SYNC_INTERVAL_MS } from '@/core/constants'
import { api, configureApi, errorMessage, login, type AuthFailure, type Snapshot } from '@/core/services/api.client'
import { loadPass, savePass, type DayPass } from '@/core/services/storage.service'
import { useCashStore } from './cash.store'
import { usePaymentQrStore } from './paymentQr.store'
import { useReturnsStore } from './returns.store'
import { useItemsStore } from './items.store'
import { usePurchasesStore } from './purchases.store'
import { useSalesStore } from './sales.store'

export type SessionStatus = 'locked' | 'loading' | 'ready' | 'error'

const ENDED = "Today's access has ended. Enter today's PIN."

/**
 * Daily access and data sync. Today's PIN gives this device a day pass that ends at the daily
 * reset (4:00 AM); then the app asks for the new PIN. While unlocked, the app reloads everything
 * from the server regularly so members see each other's entries.
 */
export const useSessionStore = defineStore('session', () => {
  const pass = ref<DayPass | null>(loadPass())
  const status = ref<SessionStatus>(pass.value ? 'loading' : 'locked')
  const message = ref('')
  const online = ref(true)
  const lastSync = ref<number | null>(null)

  let timer: ReturnType<typeof setInterval> | undefined
  let expiryTimer: ReturnType<typeof setTimeout> | undefined

  configureApi({
    getToken: () => pass.value?.token ?? '',
    onUnauthorized: () => lock(ENDED),
  })

  /** Locks when the pass has run out (timers don't fire while a phone sleeps, so this is also checked on use). */
  function expired(): boolean {
    if (pass.value && pass.value.expiresAt <= Date.now()) {
      lock(ENDED)
      return true
    }
    return !pass.value
  }

  async function refresh(): Promise<void> {
    if (expired()) return
    try {
      const snap = await api.get<Snapshot>('/snapshot')
      useItemsStore().setAll(snap.items)
      usePurchasesStore().setAll(snap.purchases)
      useSalesStore().setAll(snap.sales)
      useReturnsStore().setAll(snap.returns ?? [])
      useCashStore().setAllDays(snap.days)
      usePaymentQrStore().setInfo(snap.paymentQr ?? null)
      online.value = true
      lastSync.value = Date.now()
      status.value = 'ready'
      message.value = ''
    } catch (e) {
      if (status.value === 'locked') return // pass was refused (401)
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
    if (pass.value) expiryTimer = setTimeout(() => expired(), pass.value.expiresAt - Date.now() + 1000)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
  }

  function stopSync(): void {
    clearInterval(timer)
    clearTimeout(expiryTimer)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onVisible)
  }

  /** Called once when the app opens. */
  async function start(): Promise<void> {
    if (expired()) return
    status.value = 'loading'
    await refresh()
    // refresh() may have locked the session (pass refused)
    if ((status.value as SessionStatus) !== 'locked') startSync()
  }

  async function unlock(pin: string): Promise<'ok' | AuthFailure> {
    const result = await login(pin.trim())
    if (typeof result === 'string') return result
    pass.value = result
    savePass(result)
    message.value = ''
    await start()
    return 'ok'
  }

  /** Ends access on this device (the day pass is deleted; the PIN was never stored). */
  function lock(reason = ''): void {
    stopSync()
    pass.value = null
    savePass(null)
    status.value = 'locked'
    message.value = reason
  }

  return { status, message, online, lastSync, pass, start, refresh, unlock, lock }
})
