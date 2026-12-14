<script setup lang="ts">
import { computed, ref } from 'vue'
import { DENOMINATIONS } from '@/core/constants'
import { countCash } from '@/core/utils/cash'
import { formatMoney, formatNumber, todayISO } from '@/core/utils/format'
import { useCashStore, useSalesStore, useUiStore } from '@/stores'
import AppIcon from '@/components/ui/AppIcon.vue'

const cash = useCashStore()
const sales = useSalesStore()
const ui = useUiStore()

const date = ref(todayISO())
const counts = computed(() => cash.countsFor(date.value))
const totals = computed(() => countCash(counts.value))
const gpayEntered = computed(() => cash.gpayFor(date.value))

const round2 = (n: number) => Math.round(n * 100) / 100

/** Collected vs recorded in sales, per payment mode and overall. */
const rows = computed(() => {
  const cashSales = sales.cashOn(date.value)
  const gpaySales = sales.gpayOn(date.value)
  const gpay = gpayEntered.value ?? 0
  return [
    { label: 'Cash', counted: totals.value.amount, sales: cashSales },
    { label: 'GPay', counted: gpay, sales: gpaySales },
    { label: 'Total', counted: totals.value.amount + gpay, sales: cashSales + gpaySales },
  ].map((r) => ({ ...r, diff: round2(r.counted - r.sales) }))
})
const grandTotal = computed(() => rows.value[2]!)

const countOf = (value: number): number => counts.value[value] ?? 0
const step = (value: number, by: number): void => cash.setCount(date.value, value, countOf(value) + by)
const onCountInput = (value: number, e: Event): void =>
  cash.setCount(date.value, value, (e.target as HTMLInputElement).value)
const onGpayInput = (e: Event): void => cash.setGpay(date.value, (e.target as HTMLInputElement).value)
const useRecordedGpay = (): void => cash.setGpay(date.value, sales.gpayOn(date.value))

function clear(): void {
  cash.reset(date.value)
  ui.notify('Count cleared', 'info')
}
</script>

<template>
  <div class="split-layout cash-layout">
    <section class="glass panel">
      <div class="toolbar">
        <h2>Count notes & coins</h2>
        <label class="field narrow">Date<input v-model="date" type="date" /></label>
      </div>

      <div class="denoms">
        <div v-for="d in DENOMINATIONS" :key="d.value" class="denom-row">
          <span class="denom" :class="d.kind.toLowerCase()">₹{{ d.value }}<small>{{ d.kind }}</small></span>
          <span class="times" aria-hidden="true">×</span>
          <div class="stepper">
            <button
              type="button"
              class="icon-btn"
              :aria-label="`One less ₹${d.value}`"
              :disabled="!countOf(d.value)"
              @click="step(d.value, -1)"
            >
              <AppIcon name="minus" :size="18" />
            </button>
            <input
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              placeholder="0"
              :value="countOf(d.value) || ''"
              :aria-label="`Number of ₹${d.value} ${d.kind.toLowerCase()}s`"
              @input="onCountInput(d.value, $event)"
            />
            <button type="button" class="icon-btn" :aria-label="`One more ₹${d.value}`" @click="step(d.value, 1)">
              <AppIcon name="plus" :size="18" />
            </button>
          </div>
          <b class="amount">{{ formatMoney(d.value * countOf(d.value)) }}</b>
        </div>
      </div>

      <div class="denom-total">
        <span>Cash counted · {{ formatNumber(totals.notes) }} notes · {{ formatNumber(totals.coins) }} coins</span>
        <b>{{ formatMoney(totals.amount) }}</b>
      </div>
    </section>

    <aside class="stack">
      <section class="glass panel form">
        <h3>GPay received</h3>
        <label class="field">
          Amount shown in your GPay app for {{ date }}
          <input
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            placeholder="₹0"
            :value="gpayEntered ?? ''"
            @input="onGpayInput"
          />
        </label>
        <button type="button" class="btn ghost sm" @click="useRecordedGpay">
          Use GPay from sales ({{ formatMoney(sales.gpayOn(date)) }})
        </button>
      </section>

      <section class="glass panel">
        <span class="kpi-label">Total collected (cash + GPay)</span>
        <div class="big">{{ formatMoney(grandTotal.counted) }}</div>
        <p class="note">
          <b v-if="grandTotal.diff === 0" class="ok-text">Matches total sales</b>
          <b v-else-if="grandTotal.diff > 0" class="ok-text">Extra {{ formatMoney(grandTotal.diff) }} vs sales</b>
          <b v-else class="neg">Short {{ formatMoney(-grandTotal.diff) }} vs sales</b>
        </p>
      </section>

      <section class="glass panel">
        <h3 class="panel-title">Match with sales on {{ date }}</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th></th>
                <th class="num">Collected</th>
                <th class="num">Sales</th>
                <th class="num">Difference</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in rows" :key="r.label" :class="{ 'total-row': r.label === 'Total' }">
                <td>
                  <span v-if="r.label !== 'Total'" class="badge" :class="`tone-${r.label.toLowerCase()}`">{{ r.label }}</span>
                  <b v-else>Total</b>
                </td>
                <td class="num">{{ formatMoney(r.counted) }}</td>
                <td class="num">{{ formatMoney(r.sales) }}</td>
                <td class="num">
                  <b v-if="r.diff === 0" class="ok-text">✓ Match</b>
                  <b v-else-if="r.diff > 0" class="ok-text">+{{ formatMoney(r.diff) }}</b>
                  <b v-else class="neg">−{{ formatMoney(-r.diff) }}</b>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <button
        type="button"
        class="btn ghost"
        :disabled="!totals.amount && gpayEntered === null"
        @click="clear"
      >
        Clear this day's count
      </button>
    </aside>
  </div>
</template>
