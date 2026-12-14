import { computed } from 'vue'
import { useSalesStore, useUiStore } from '@/stores'

/** Member names already used in sales, for suggestions. */
export function usePeople() {
  const sales = useSalesStore()
  const ui = useUiStore()

  return computed(() => {
    const names = new Map<string, string>()
    for (const e of [...sales.sales, { person: ui.lastPerson }]) {
      const name = e.person?.trim()
      if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name)
    }
    return [...names.values()].sort((a, b) => a.localeCompare(b))
  })
}
