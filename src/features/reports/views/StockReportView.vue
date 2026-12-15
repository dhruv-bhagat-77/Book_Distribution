<script setup lang="ts">
import { computed } from 'vue'
import type { StockLine } from '@/core/types'
import { formatNumber } from '@/core/utils/format'
import { useInventoryStore, useUiStore } from '@/stores'
import KpiCard from '@/components/ui/KpiCard.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const inventory = useInventoryStore()
const ui = useUiStore()
const maxBought = computed(() => Math.max(1, ...inventory.stockLines.map((l) => l.bought)))
const hasSponsored = (l: StockLine): boolean => l.item.sponsoredPrice != null || l.sponsored.bought > 0
const sum = (f: (l: StockLine) => number) => inventory.stockLines.reduce((a, l) => a + f(l), 0)
</script>

<template>
  <div class="stack">
    <div class="kpi-grid">
      <KpiCard label="Pieces bought" :value="formatNumber(sum((l) => l.bought))" icon="buy" />
      <KpiCard label="Pieces sold" :value="formatNumber(sum((l) => l.sold))" icon="sell" />
      <KpiCard label="Stock remaining" :value="formatNumber(inventory.totals.pieces)" tone="accent" icon="layers" />
      <KpiCard
        label="Low or out of stock"
        :value="formatNumber(inventory.lowStock.length)"
        :tone="inventory.lowStock.length ? 'alert' : undefined"
        icon="alert"
      />
    </div>

    <section class="glass panel">
      <div class="toolbar">
        <h2>Stock remaining</h2>
        <label class="field narrow">
          Low-stock alert at<input v-model.number="ui.lowStockThreshold" type="number" min="0" />
        </label>
      </div>
      <EmptyState v-if="!inventory.stockLines.length">No items yet.</EmptyState>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th class="num">Bought</th>
              <th class="num">Sold</th>
              <th class="num">Returned</th>
              <th class="num">Regular left</th>
              <th class="num">Sponsored left</th>
              <th class="num">Remaining</th>
              <th class="level-col">Level</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in inventory.stockLines" :key="l.item.id">
              <td>
                {{ l.item.name }}
                <span v-if="l.stock <= 0" class="neg">· out of stock</span>
                <span v-else-if="inventory.isLow(l)" class="neg">· low</span>
              </td>
              <td class="num">{{ formatNumber(l.bought) }}</td>
              <td class="num">{{ formatNumber(l.sold) }}</td>
              <td class="num">{{ formatNumber(l.returned) }}</td>
              <td class="num">{{ formatNumber(l.regular.stock) }}</td>
              <td class="num">{{ hasSponsored(l) ? formatNumber(l.sponsored.stock) : '–' }}</td>
              <td class="num" :class="{ neg: inventory.isLow(l) }">
                <b>{{ formatNumber(l.stock) }}</b>
              </td>
              <td>
                <div class="bar">
                  <i :class="{ low: inventory.isLow(l) }" :style="{ width: (Math.max(0, l.stock) / maxBought) * 100 + '%' }" />
                </div>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td class="num">{{ formatNumber(sum((l) => l.bought)) }}</td>
              <td class="num">{{ formatNumber(sum((l) => l.sold)) }}</td>
              <td class="num">{{ formatNumber(sum((l) => l.returned)) }}</td>
              <td class="num">{{ formatNumber(sum((l) => l.regular.stock)) }}</td>
              <td class="num">{{ formatNumber(sum((l) => l.sponsored.stock)) }}</td>
              <td class="num">{{ formatNumber(sum((l) => l.stock)) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p class="note">
        Remaining = bought − sold − returned, counted separately for regular and sponsored copies. Sponsored sales use sponsored
        copies only. It updates automatically on every buy and sell.
      </p>
    </section>
  </div>
</template>
