<script setup lang="ts">
import { computed } from 'vue'
import type { Sale } from '@/core/types'
import { lineTotal, personOf } from '@/core/utils/calc'
import { formatMoney, formatNumber } from '@/core/utils/format'
import { useItemsStore } from '@/stores'
import EmptyState from '@/components/ui/EmptyState.vue'

const props = defineProps<{ rows: Sale[]; editingId?: string; readonly?: boolean }>()
const emit = defineEmits<{ edit: [sale: Sale]; remove: [sale: Sale] }>()
const itemsStore = useItemsStore()

const totals = computed(() => ({
  qty: props.rows.reduce((a, s) => a + s.qty, 0),
  amount: props.rows.reduce((a, s) => a + lineTotal(s.qty, s.unitPrice), 0),
}))
</script>

<template>
  <EmptyState v-if="!rows.length">No sales found.</EmptyState>
  <div v-else class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Item</th>
          <th>Person</th>
          <th>Customer</th>
          <th>Payment</th>
          <th class="num">Qty</th>
          <th class="num">Price</th>
          <th class="num">Total</th>
          <th v-if="!readonly"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in rows" :key="s.id" :class="{ editing: s.id === editingId }">
          <td class="nowrap">{{ s.date }}</td>
          <td>{{ itemsStore.nameOf(s.itemId) }}</td>
          <td><b>{{ personOf(s) }}</b></td>
          <td>{{ s.customer }}</td>
          <td>
            <span class="badge" :class="`tone-${s.paymentMode.toLowerCase()}`">{{ s.paymentMode }}</span>
            <small v-if="s.paymentRef" class="ref">{{ s.paymentRef }}</small>
          </td>
          <td class="num">{{ formatNumber(s.qty) }}</td>
          <td class="num">
            {{ formatMoney(s.unitPrice) }}
            <small v-if="s.priceType === 'Sponsored'" class="ref">Sponsored</small>
          </td>
          <td class="num"><b>{{ formatMoney(lineTotal(s.qty, s.unitPrice)) }}</b></td>
          <td v-if="!readonly">
            <div class="btns nowrap">
              <button type="button" class="btn ghost sm" @click="emit('edit', s)">Edit</button>
              <button type="button" class="btn danger sm" @click="emit('remove', s)">Delete</button>
            </div>
          </td>
        </tr>
      </tbody>
      <tfoot v-if="!readonly">
        <tr>
          <td colspan="5">Total</td>
          <td class="num">{{ formatNumber(totals.qty) }}</td>
          <td></td>
          <td class="num">{{ formatMoney(totals.amount) }}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>
