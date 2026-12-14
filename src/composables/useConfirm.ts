import { reactive } from 'vue'

/** State and handlers for a ConfirmDialog. */
export function useConfirm() {
  const state = reactive({ open: false, message: '', action: null as null | (() => void) })

  function ask(message: string, action: () => void): void {
    state.message = message
    state.action = action
    state.open = true
  }
  function cancel(): void {
    state.open = false
    state.action = null
  }
  function confirm(): void {
    state.action?.()
    cancel()
  }

  return { state, ask, confirm, cancel }
}
