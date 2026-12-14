import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { loadPrefs, savePrefs } from '@/core/services/storage.service'

export type ToastTone = 'success' | 'error' | 'info'

export const useUiStore = defineStore('ui', () => {
  const prefs = loadPrefs()
  const sidebarCollapsed = ref(prefs.sidebarCollapsed)
  const lowStockThreshold = ref(prefs.lowStockThreshold)
  /** Member name used last on this device; pre-fills the Person field. */
  const lastPerson = ref(prefs.lastPerson)
  const mobileNavOpen = ref(false)
  const toast = ref<{ id: number; message: string; tone: ToastTone } | null>(null)

  let timer: ReturnType<typeof setTimeout> | undefined
  function notify(message: string, tone: ToastTone = 'success'): void {
    toast.value = { id: Date.now(), message, tone }
    clearTimeout(timer)
    timer = setTimeout(() => (toast.value = null), 2800)
  }

  watch([sidebarCollapsed, lowStockThreshold, lastPerson], ([collapsed, low, person]) =>
    savePrefs({ sidebarCollapsed: collapsed, lowStockThreshold: Number(low) || 0, lastPerson: person }),
  )

  return { sidebarCollapsed, lowStockThreshold, lastPerson, mobileNavOpen, toast, notify }
})
