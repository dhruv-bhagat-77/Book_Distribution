import { computed, ref } from 'vue'

/** Chrome/Edge/Android event that lets the app show its own "Install" button. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const deferred = ref<BeforeInstallPromptEvent | null>(null)
const installed = ref(
  typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true),
)

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred.value = e as BeforeInstallPromptEvent
  })
  window.addEventListener('appinstalled', () => {
    installed.value = true
    deferred.value = null
  })
}

const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

/**
 * Install support: on Android/desktop shows the browser's install dialog; on iPhone/iPad (no such dialog)
 * the caller shows "Share → Add to Home Screen" instructions instead.
 */
export function useInstallPrompt() {
  const canPrompt = computed(() => !installed.value && deferred.value !== null)
  const showIosHint = computed(() => !installed.value && isIos)

  async function install(): Promise<boolean> {
    const event = deferred.value
    if (!event) return false
    await event.prompt()
    const { outcome } = await event.userChoice
    deferred.value = null
    return outcome === 'accepted'
  }

  return { canPrompt, showIosHint, installed, install }
}
