<script setup lang="ts">
import { computed, ref } from 'vue'
import { PAYMENT_FILTERS, type PaymentFilter } from '@/core/constants'
import { groupSalesByDay, groupSalesByItem, groupSalesByPerson, personOf, summarizeSales } from '@/core/utils/calc'
import { formatMoney, formatNumber } from '@/core/utils/format'
import { useInventoryStore, useItemsStore, useSalesStore } from '@/stores'
import KpiCard from '@/components/ui/KpiCard.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import PaymentSplitBar from '@/components/ui/PaymentSplitBar.vue'

const salesStore = useSalesStore()
const itemsStore = useItemsStore()
const inventory = useInventoryStore()

const from = ref('')
const to = ref('')
const payment = ref<PaymentFilter>('All')
const person = ref('')

const people = computed(() => [...new Set(salesStore.sales.map(personOf))].sort((a, b) => a.localeCompare(b)))

const filtered = computed(() =>
  salesStore.sales.filter(
    (s) =>
      (!from.value || s.date >= from.value) &&
      (!to.value || s.date <= to.value) &&
      (payment.value === 'All' || s.paymentMode === payment.value) &&
      (!person.value || personOf(s) === person.value),
  ),
)
const byPerson = computed(() => groupSalesByPerson(filtered.value))
const summary = computed(() => summarizeSales(filtered.value))
const byItem = computed(() => groupSalesByItem(filtered.value, itemsStore.byId))
const byDay = computed(() => groupSalesByDay(filtered.value))

function reset(): void {
  from.value = ''
  to.value = ''
  payment.value = 'All'
  person.value = ''
}
</script>

<template>
  <div class="stack">
    <section class="glass panel filters">
      <label class="field narrow">From<input v-model="from" type="date" /></label>
      <label class="field narrow">To<input v-model="to" type="date" /></label>
      <div class="field">
        Payment
        <SegmentedControl v-model="payment" :options="PAYMENT_FILTERS" name="reportPayment" label="Payment" size="sm" />
      </div>
      <label class="field narrow">
        Person
        <select v-model="person">
          <option value="">Everyone</option>
          <option v-for="p in people" :key="p" :value="p">{{ p }}</option>
        </select>
      </label>
      <button type="button" class="btn ghost" @click="reset">Reset</button>
    </section>

    <EmptyState v-if="!filtered.length" class="glass">No sales in this period.</EmptyState>
    <template v-else>
      <div class="kpi-grid">
        <KpiCard label="Total sales" :value="formatMoney(summary.revenue)" tone="accent" icon="trend" />
        <KpiCard label="Cash collected" :value="formatMoney(summary.cash)" tone="cash" icon="wallet" />
        <KpiCard label="GPay collected" :value="formatMoney(summary.gpay)" tone="gpay" icon="phone" />
        <KpiCard label="Pieces sold" :value="formatNumber(summary.qty)" icon="sell" />
        <KpiCard label="Sold as sponsored" :value="formatNumber(summary.sponsoredQty)" icon="tag" />
      </div>

      <section class="glass panel">
        <h3 class="panel-title">Cash vs GPay</h3>
        <PaymentSplitBar :cash="summary.cash" :gpay="summary.gpay" />
      </section>

      <section class="glass panel">
        <h3 class="panel-title">By person</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Person</th>
                <th class="num">Sales</th>
                <th class="num">Sponsored</th>
                <th class="num">Cash</th>
                <th class="num">GPay</th>
                <th class="num">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in byPerson" :key="g.person">
                <td><b>{{ g.person }}</b></td>
                <td class="num">{{ formatNumber(g.count) }}</td>
                <td class="num">{{ formatNumber(g.sponsoredQty) }}</td>
                <td class="num">{{ formatMoney(g.cash) }}</td>
                <td class="num">{{ formatMoney(g.gpay) }}</td>
                <td class="num"><b>{{ formatMoney(g.revenue) }}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="glass panel">
        <h3 class="panel-title">By item</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th class="num">Sales</th>
                <th class="num">Sponsored</th>
                <th class="num">Cash</th>
                <th class="num">GPay</th>
                <th class="num">Total</th>
                <th class="num">Stock remaining</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in byItem" :key="g.itemId">
                <td>{{ g.name }}</td>
                <td class="num">{{ formatNumber(g.count) }}</td>
                <td class="num">{{ formatNumber(g.sponsoredQty) }}</td>
                <td class="num">{{ formatMoney(g.cash) }}</td>
                <td class="num">{{ formatMoney(g.gpay) }}</td>
                <td class="num"><b>{{ formatMoney(g.revenue) }}</b></td>
                <td class="num">{{ formatNumber(inventory.lineByItem.get(g.itemId)?.stock ?? 0) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td class="num">{{ formatNumber(summary.count) }}</td>
                <td class="num">{{ formatNumber(summary.sponsoredQty) }}</td>
                <td class="num">{{ formatMoney(summary.cash) }}</td>
                <td class="num">{{ formatMoney(summary.gpay) }}</td>
                <td class="num">{{ formatMoney(summary.revenue) }}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section class="glass panel">
        <h3 class="panel-title">Day-wise collection</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th class="num">Cash</th>
                <th class="num">GPay</th>
                <th class="num">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in byDay" :key="d.date">
                <td>{{ d.date }}</td>
                <td class="num">{{ formatMoney(d.cash) }}</td>
                <td class="num">{{ formatMoney(d.gpay) }}</td>
                <td class="num"><b>{{ formatMoney(d.total) }}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
    <p class="note">Total = quantity × sell price.</p>
  </div>
</template>
