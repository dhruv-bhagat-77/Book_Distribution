import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Purchase, PurchaseInput, Result } from '@/core/types'
import { api, errorMessage } from '@/core/services/api.client'
import { fail, ok } from '@/core/utils/result'
import { purchaseType } from '@/core/utils/calc'
import { useItemsStore } from './items.store'
import { useInventoryStore } from './inventory.store'

export const usePurchasesStore = defineStore('purchases', () => {
  const purchases = ref<Purchase[]>([])

  const setAll = (list: Purchase[]): void => {
    purchases.value = list
  }

  const countByItem = (itemId: string): number => purchases.value.filter((p) => p.itemId === itemId).length

  /** Quick check before calling the server; the server checks again. */
  function validate(input: PurchaseInput): string | null {
    const item = useItemsStore().byId.get(input.itemId)
    if (!item) return 'Choose an item'
    if (input.priceType === 'Sponsored' && item.sponsoredPrice == null)
      return `${item.name} has no sponsored price. Add one under Items first.`
    if (!Number.isInteger(input.qty) || input.qty <= 0) return 'Quantity must be a whole number above 0'
    if (!input.date) return 'Date is required'
    return null
  }

  /** Reducing, moving or removing a purchase must not push its type's stock below what was already sold. */
  function checkStockAfterChange(current: Purchase, next: PurchaseInput | null): string | null {
    const type = purchaseType(current)
    const stock = useInventoryStore().available(current.itemId, type)
    const same = next && next.itemId === current.itemId && next.priceType === type
    const after = stock - current.qty + (same ? next.qty : 0)
    return after < 0
      ? `Can't do that: ${-after} more ${type.toLowerCase()} pieces of this item were already sold or returned.`
      : null
  }

  async function create(input: PurchaseInput): Promise<Result<Purchase>> {
    const error = validate(input)
    if (error) return fail(error)
    try {
      const purchase = await api.post<Purchase>('/purchases', input)
      purchases.value = [...purchases.value, purchase]
      return ok(purchase)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function update(id: string, input: PurchaseInput): Promise<Result<Purchase>> {
    const current = purchases.value.find((p) => p.id === id)
    if (!current) return fail('Entry not found')
    const error = validate(input) ?? checkStockAfterChange(current, input)
    if (error) return fail(error)
    try {
      const purchase = await api.put<Purchase>(`/purchases/${id}`, input)
      purchases.value = purchases.value.map((p) => (p.id === id ? purchase : p))
      return ok(purchase)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function remove(id: string): Promise<Result<true>> {
    const current = purchases.value.find((p) => p.id === id)
    if (!current) return fail('Entry not found')
    const error = checkStockAfterChange(current, null)
    if (error) return fail(error)
    try {
      await api.delete(`/purchases/${id}`)
      purchases.value = purchases.value.filter((p) => p.id !== id)
      return ok(true)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  return { purchases, setAll, countByItem, create, update, remove }
})
