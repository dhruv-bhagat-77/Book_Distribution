import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { PriceType, StockLine } from '@/core/types'
import { availableQty, buildStockLines, summarizeSales } from '@/core/utils/calc'
import { useItemsStore } from './items.store'
import { usePurchasesStore } from './purchases.store'
import { useReturnsStore } from './returns.store'
import { useSalesStore } from './sales.store'
import { useUiStore } from './ui.store'

/** Read-only view over items, purchases and sales: stock levels and KPIs. */
export const useInventoryStore = defineStore('inventory', () => {
  const items = useItemsStore()
  const purchases = usePurchasesStore()
  const sales = useSalesStore()
  const returns = useReturnsStore()
  const ui = useUiStore()

  const stockLines = computed(() => buildStockLines(items.items, purchases.purchases, sales.sales, returns.returns))
  const lineByItem = computed(() => new Map(stockLines.value.map((l) => [l.item.id, l])))

  const isLow = (line: StockLine): boolean => line.stock <= ui.lowStockThreshold
  const lowStock = computed(() => stockLines.value.filter(isLow))

  const totals = computed(() => ({
    pieces: stockLines.value.reduce((a, l) => a + Math.max(l.stock, 0), 0),
  }))

  const salesSummary = computed(() => summarizeSales(sales.sales))

  const available = (itemId: string, type: PriceType, exceptSaleId?: string, exceptReturnId?: string): number =>
    availableQty(itemId, type, purchases.purchases, sales.sales, exceptSaleId, returns.returns, exceptReturnId)

  return { stockLines, lineByItem, lowStock, totals, salesSummary, isLow, available }
})
