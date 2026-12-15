<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Sale } from '@/core/types'
import { groupSalesByDay } from '@/core/utils/calc'
import { formatMoney, formatMoneyShort, todayISO } from '@/core/utils/format'

/** Sales per day for the last 14 days, Cash and GPay stacked. */
const props = defineProps<{ sales: Sale[] }>()

const DAYS = 14
type Day = { date: string; cash: number; gpay: number; total: number; label: string; long: string }

const days = computed<Day[]>(() => {
  const byDate = new Map(groupSalesByDay(props.sales).map((d) => [d.date, d]))
  const now = new Date()
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS - 1 - i))
    const date = todayISO(d)
    const sums = byDate.get(date) ?? { cash: 0, gpay: 0, total: 0 }
    return {
      date,
      ...sums,
      label: String(d.getDate()),
      long: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
    }
  })
})

/** Round the top of the axis up to 1, 2 or 5 × a power of ten. */
function niceMax(v: number): number {
  if (v <= 0) return 1000
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}
const max = computed(() => niceMax(Math.max(...days.value.map((d) => d.total))))
const ticks = computed(() => [0, max.value / 2, max.value])
const periodTotal = computed(() => days.value.reduce((a, d) => a + d.total, 0))
const best = computed(() => days.value.reduce((b, d) => (d.total > b.total ? d : b), days.value[0]!))
const pct = (v: number): string => `${(v / max.value) * 100}%`

const hover = ref<number | null>(null)
</script>

<template>
  <div class="chart">
    <div class="chart-head">
      <div class="chart-legend" aria-hidden="true">
        <span><i class="swatch s-cash" />Cash</span>
        <span><i class="swatch s-gpay" />GPay</span>
      </div>
      <span class="note">Last 14 days · {{ formatMoney(periodTotal) }}</span>
    </div>

    <div class="chart-plot" @mouseleave="hover = null">
      <div class="chart-grid" aria-hidden="true">
        <div v-for="t in ticks" :key="t" class="gridline" :style="{ bottom: pct(t) }">
          <span>{{ formatMoneyShort(t) }}</span>
        </div>
      </div>
      <div class="chart-cols">
        <div
          v-for="(d, i) in days"
          :key="d.date"
          class="chart-col"
          tabindex="0"
          :aria-label="`${d.long}: Cash ${formatMoney(d.cash)}, GPay ${formatMoney(d.gpay)}, total ${formatMoney(d.total)}`"
          @mouseenter="hover = i"
          @focus="hover = i"
          @blur="hover = null"
        >
          <span v-if="d.total > 0 && d.date === best.date" class="bar-label" :style="{ bottom: pct(d.total) }">
            {{ formatMoneyShort(d.total) }}
          </span>
          <div class="vbar" :style="{ height: pct(d.total) }">
            <i v-if="d.gpay" class="cseg s-gpay" :style="{ flexGrow: d.gpay }" />
            <i v-if="d.cash" class="cseg s-cash" :style="{ flexGrow: d.cash }" />
          </div>
          <div v-if="hover === i" class="chart-tip" :class="{ right: i > DAYS / 2 }" role="status">
            <b>{{ d.long }}</b>
            <span><i class="swatch s-cash" />Cash {{ formatMoney(d.cash) }}</span>
            <span><i class="swatch s-gpay" />GPay {{ formatMoney(d.gpay) }}</span>
            <span class="tip-total">Total {{ formatMoney(d.total) }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="chart-x" aria-hidden="true">
      <span v-for="d in days" :key="d.date">{{ d.label }}</span>
    </div>

    <table class="sr-only">
      <caption>Sales per day, last 14 days</caption>
      <thead><tr><th>Date</th><th>Cash</th><th>GPay</th><th>Total</th></tr></thead>
      <tbody>
        <tr v-for="d in days" :key="d.date">
          <td>{{ d.long }}</td><td>{{ formatMoney(d.cash) }}</td><td>{{ formatMoney(d.gpay) }}</td><td>{{ formatMoney(d.total) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
