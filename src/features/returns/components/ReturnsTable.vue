<script setup lang="ts">
import { computed } from 'vue'
import type { StockReturn } from '@/core/types'
import { formatNumber } from '@/core/utils/format'
import { useItemsStore } from '@/stores'
import EmptyState from '@/components/ui/EmptyState.vue'

const props = defineProps<{ rows: StockReturn[]; editingId?: string }>()
const emit = defineEmits<{ edit: [entry: StockReturn]; remove: [entry: StockReturn] }>()
const itemsStore = useItemsStore()

const totalQty = computed(() => props.rows.reduce((a, r) => a + r.qty, 0))
</script>

<template>
  <EmptyState v-if="!rows.length">No returns found.</EmptyState>
  <div v-else class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Item</th>
          <th>Returned to / reason</th>
          <th class="num">Qty</th>
          <th><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.id" :class="{ editing: r.id === editingId }">
          <td class="nowrap">{{ r.date }}</td>
          <td>
            {{ itemsStore.nameOf(r.itemId) }}
            <small v-if="r.priceType === 'Sponsored'" class="ref">Sponsored</small>
          </td>
          <td>{{ r.note || '–' }}</td>
          <td class="num"><b>{{ formatNumber(r.qty) }}</b></td>
          <td>
            <div class="btns nowrap">
              <button type="button" class="btn ghost sm" @click="emit('edit', r)">Edit</button>
              <button type="button" class="btn danger sm" @click="emit('remove', r)">Delete</button>
            </div>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td colspan="3">Total pieces returned</td>
          <td class="num">{{ formatNumber(totalQty) }}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>
