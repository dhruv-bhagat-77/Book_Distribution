import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { PaymentMode, Result, Sale, SaleInput } from '@/core/types'
import { PAYMENT_MODES, PRICE_TYPES } from '@/core/constants'
import { api, errorMessage } from '@/core/services/api.client'
import { lineTotal } from '@/core/utils/calc'
import { formatNumber, todayISO } from '@/core/utils/format'
import { fail, ok } from '@/core/utils/result'
import { useItemsStore } from './items.store'
import { useInventoryStore } from './inventory.store'

export const useSalesStore = defineStore('sales', () => {
  const sales = ref<Sale[]>([])

  const setAll = (list: Sale[]): void => {
    sales.value = list
  }

  const countByItem = (itemId: string): number => sales.value.filter((s) => s.itemId === itemId).length

  const todayTotal = computed(() => {
    const today = todayISO()
    return sales.value.filter((s) => s.date === today).reduce((a, s) => a + lineTotal(s.qty, s.unitPrice), 0)
  })

  /** Amount recorded in sales on a date for one payment mode. */
  const amountOn = (date: string, mode: PaymentMode): number =>
    sales.value
      .filter((s) => s.date === date && s.paymentMode === mode)
      .reduce((a, s) => a + lineTotal(s.qty, s.unitPrice), 0)
  const cashOn = (date: string): number => amountOn(date, 'Cash')
  const gpayOn = (date: string): number => amountOn(date, 'GPay')

  /** Quick check before calling the server; the server checks again, including stock. */
  function validate(input: SaleInput, exceptId?: string): string | null {
    if (!useItemsStore().byId.has(input.itemId)) return 'Choose an item'
    if (!Number.isInteger(input.qty) || input.qty <= 0) return 'Quantity must be a whole number above 0'
    if (!Number.isInteger(input.unitPrice) || input.unitPrice < 0)
      return 'Price must be a whole number of rupees (no paise)'
    if (!input.person.trim()) return 'Enter the person who made this sale'
    if (!PRICE_TYPES.includes(input.priceType)) return 'Choose Regular or Sponsored'
    if (!PAYMENT_MODES.includes(input.paymentMode)) return 'Choose Cash or GPay'
    if (!input.date) return 'Date is required'
    const available = useInventoryStore().available(input.itemId, input.priceType, exceptId)
    if (input.qty > available)
      return `Only ${formatNumber(available)} ${input.priceType.toLowerCase()} copies in stock for this item`
    return null
  }

  const clean = (input: SaleInput): SaleInput => ({
    ...input,
    customer: input.customer.trim(),
    person: input.person.trim(),
    paymentRef: input.paymentMode === 'GPay' ? input.paymentRef.trim() : '',
  })

  async function create(input: SaleInput): Promise<Result<Sale>> {
    const error = validate(input)
    if (error) return fail(error)
    try {
      const sale = await api.post<Sale>('/sales', clean(input))
      sales.value = [...sales.value, sale]
      return ok(sale)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function update(id: string, input: SaleInput): Promise<Result<Sale>> {
    if (!sales.value.some((s) => s.id === id)) return fail('Sale not found')
    const error = validate(input, id)
    if (error) return fail(error)
    try {
      const sale = await api.put<Sale>(`/sales/${id}`, clean(input))
      sales.value = sales.value.map((s) => (s.id === id ? sale : s))
      return ok(sale)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function remove(id: string): Promise<Result<true>> {
    try {
      await api.delete(`/sales/${id}`)
      sales.value = sales.value.filter((s) => s.id !== id)
      return ok(true)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  return { sales, setAll, todayTotal, cashOn, gpayOn, countByItem, create, update, remove }
})
