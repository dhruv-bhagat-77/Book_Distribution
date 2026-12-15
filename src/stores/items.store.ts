import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Item, ItemInput, Result } from '@/core/types'
import { api, errorMessage } from '@/core/services/api.client'
import { normalize } from '@/core/utils/format'
import { fail, ok } from '@/core/utils/result'
import { usePurchasesStore } from './purchases.store'
import { useSalesStore } from './sales.store'

export const useItemsStore = defineStore('items', () => {
  const items = ref<Item[]>([])

  const sorted = computed(() => [...items.value].sort((a, b) => a.name.localeCompare(b.name)))
  const byId = computed(() => new Map(items.value.map((i) => [i.id, i])))
  const nameOf = (id: string): string => byId.value.get(id)?.name ?? 'Unknown item'

  const setAll = (list: Item[]): void => {
    items.value = list
  }

  /** Quick check before calling the server; the server checks again. */
  function validate(input: ItemInput, id?: string): string | null {
    const name = input.name.trim()
    if (!name) return 'Item name is required'
    if (!Number.isInteger(input.price) || input.price < 0) return 'Price must be a whole number of rupees (no paise)'
    if (input.sponsoredPrice !== null && (!Number.isInteger(input.sponsoredPrice) || input.sponsoredPrice < 0))
      return 'Sponsored price must be a whole number of rupees (no paise)'
    if (items.value.some((i) => i.id !== id && normalize(i.name) === normalize(name)))
      return 'An item with this name already exists'
    return null
  }

  const clean = (input: ItemInput): ItemInput => ({ ...input, name: input.name.trim() })

  async function create(input: ItemInput): Promise<Result<Item>> {
    const error = validate(input)
    if (error) return fail(error)
    try {
      const item = await api.post<Item>('/items', clean(input))
      items.value = [...items.value, item]
      return ok(item)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function update(id: string, input: ItemInput): Promise<Result<Item>> {
    const error = validate(input, id)
    if (error) return fail(error)
    try {
      const item = await api.put<Item>(`/items/${id}`, clean(input))
      items.value = items.value.map((i) => (i.id === id ? item : i))
      return ok(item)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function remove(id: string): Promise<Result<true>> {
    const used = usePurchasesStore().countByItem(id) + useSalesStore().countByItem(id)
    if (used) return fail(`This item is used in ${used} buy/sell entries. Delete those first.`)
    try {
      await api.delete(`/items/${id}`)
      items.value = items.value.filter((i) => i.id !== id)
      return ok(true)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  return { items, sorted, byId, nameOf, setAll, create, update, remove }
})
