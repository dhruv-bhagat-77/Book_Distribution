<script setup lang="ts">
import { computed } from 'vue'
import type { StockLine } from '@/core/types'
import { formatMoney, formatNumber } from '@/core/utils/format'
import { byDateDesc } from '@/core/utils/sort'
import { useInventoryStore, useSalesStore } from '@/stores'
import KpiCard from '@/components/ui/KpiCard.vue'
import PaymentSplitBar from '@/components/ui/PaymentSplitBar.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SalesTable from '@/features/sales/components/SalesTable.vue'
import SalesByDayChart from '../components/SalesByDayChart.vue'
import BooksSoldChart from '../components/BooksSoldChart.vue'

const inventory = useInventoryStore()
const salesStore = useSalesStore()

const s = computed(() => inventory.salesSummary)
const recent = computed(() => [...salesStore.sales].sort(byDateDesc).slice(0, 6))

// show the Regular/Sponsored split only for items that can be (or were) sponsored
const hasSponsored = (l: StockLine): boolean => l.item.sponsoredPrice != null || l.sponsored.bought > 0
const maxStock = computed(() => Math.max(1, ...inventory.stockLines.map((l) => l.stock)))
const barWidth = (stock: number): string => `${(Math.max(0, stock) / maxStock.value) * 100}%`
</script>

<template>
  <div class="stack">
    <div class="kpi-grid">
      <KpiCard label="Total sales" :value="formatMoney(s.revenue)" tone="accent" icon="trend" />
      <KpiCard label="Cash" :value="formatMoney(s.cash)" tone="cash" icon="wallet" />
      <KpiCard label="GPay" :value="formatMoney(s.gpay)" tone="gpay" icon="phone" />
      <KpiCard label="Pieces in stock" :value="formatNumber(inventory.totals.pieces)" icon="layers" />
      <KpiCard
        label="Low or out of stock"
        :value="formatNumber(inventory.lowStock.length)"
        :tone="inventory.lowStock.length ? 'alert' : undefined"
        icon="alert"
      />
    </div>

    <div class="two-col">
      <section class="glass panel">
        <h3 class="panel-title">Sales by day</h3>
        <SalesByDayChart :sales="salesStore.sales" />
      </section>
      <section class="glass panel">
        <h3 class="panel-title">Books sold</h3>
        <BooksSoldChart :lines="inventory.stockLines" />
      </section>
    </div>

    <section class="glass panel">
      <div class="toolbar">
        <h2>Stock by book</h2>
        <RouterLink to="/purchases" class="btn ghost sm"><AppIcon name="plus" :size="16" />Buy stock</RouterLink>
      </div>
      <p v-if="!inventory.stockLines.length" class="note">No items yet.</p>
      <div v-else class="stock-tiles">
        <div
          v-for="l in inventory.stockLines"
          :key="l.item.id"
          class="stock-tile"
          :class="{ low: inventory.isLow(l), out: l.stock <= 0 }"
        >
          <span class="stock-name">{{ l.item.name }}</span>
          <b>{{ formatNumber(l.stock) }}</b>
          <span class="stock-sub">
            {{ l.stock <= 0 ? 'Out of stock' : inventory.isLow(l) ? 'Low stock' : 'in stock' }}
            · {{ formatNumber(l.sold) }} sold<template v-if="l.returned">
              · {{ formatNumber(l.returned) }} returned</template
            >
          </span>
          <span v-if="hasSponsored(l)" class="stock-split">
            {{ formatNumber(l.regular.stock) }} regular · {{ formatNumber(l.sponsored.stock) }} sponsored
          </span>
          <div class="bar"><i :class="{ low: inventory.isLow(l) }" :style="{ width: barWidth(l.stock) }" /></div>
        </div>
      </div>
    </section>

    <div class="two-col">
      <section class="glass panel">
        <div class="toolbar">
          <h2>Recent sales</h2>
          <RouterLink to="/reports/sales" class="btn ghost sm">Sales report</RouterLink>
        </div>
        <SalesTable :rows="recent" readonly />
      </section>

      <div class="stack">
        <section class="glass panel">
          <h3 class="panel-title">Quick actions</h3>
          <div class="btns">
            <RouterLink to="/sales" class="btn primary"><AppIcon name="sell" :size="18" />New sale</RouterLink>
            <RouterLink to="/purchases" class="btn ghost"><AppIcon name="buy" :size="18" />Buy stock</RouterLink>
            <RouterLink to="/cash-counter" class="btn ghost"><AppIcon name="calculator" :size="18" />Count cash</RouterLink>
          </div>
        </section>

        <section class="glass panel">
          <h3 class="panel-title">Cash vs GPay</h3>
          <PaymentSplitBar :cash="s.cash" :gpay="s.gpay" />
        </section>
      </div>
    </div>
  </div>
</template>
