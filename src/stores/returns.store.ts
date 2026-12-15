import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Result, StockReturn, StockReturnInput } from '@/core/types'
import { PRICE_TYPES } from '@/core/constants'
import { api, errorMessage } from '@/core/services/api.client'
import { formatNumber } from '@/core/utils/format'
import { fail, ok } from '@/core/utils/result'
import { useItemsStore } from './items.store'
import { useInventoryStore } from './inventory.store'

/** Unsold copies returned to the supplier or temple. */
export const useReturnsStore = defineStore('returns', () => {
  const returns = ref<StockReturn[]>([])

  const setAll = (list: StockReturn[]): void => {
    returns.value = list
  }

  /** Quick check before calling the server; the server checks again, including stock. */
  function validate(input: StockReturnInput, exceptId?: string): string | null {
    if (!useItemsStore().byId.has(input.itemId)) return 'Choose an item'
    if (!PRICE_TYPES.includes(input.priceType)) return 'Choose Regular or Sponsored'
    if (!Number.isInteger(input.qty) || input.qty <= 0) return 'Quantity must be a whole number above 0'
    if (!input.date) return 'Date is required'
    const available = useInventoryStore().available(input.itemId, input.priceType, undefined, exceptId)
    if (input.qty > available)
      return `Only ${formatNumber(available)} ${input.priceType.toLowerCase()} copies in stock to return`
    return null
  }

  const clean = (input: StockReturnInput): StockReturnInput => ({ ...input, note: input.note.trim() })

  async function create(input: StockReturnInput): Promise<Result<StockReturn>> {
    const error = validate(input)
    if (error) return fail(error)
    try {
      const entry = await api.post<StockReturn>('/returns', clean(input))
      returns.value = [...returns.value, entry]
      return ok(entry)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function update(id: string, input: StockReturnInput): Promise<Result<StockReturn>> {
    const error = validate(input, id)
    if (error) return fail(error)
    try {
      const entry = await api.put<StockReturn>(`/returns/${id}`, clean(input))
      returns.value = returns.value.map((r) => (r.id === id ? entry : r))
      return ok(entry)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function remove(id: string): Promise<Result<true>> {
    try {
      await api.delete(`/returns/${id}`)
      returns.value = returns.value.filter((r) => r.id !== id)
      return ok(true)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  return { returns, setAll, create, update, remove }
})
