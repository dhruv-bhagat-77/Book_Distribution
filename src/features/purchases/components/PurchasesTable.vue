<script setup lang="ts">
import { computed } from 'vue'
import type { Purchase } from '@/core/types'
import { purchaseType } from '@/core/utils/calc'
import { formatNumber } from '@/core/utils/format'
import { useItemsStore } from '@/stores'
import EmptyState from '@/components/ui/EmptyState.vue'

const props = defineProps<{ rows: Purchase[]; editingId?: string }>()
const emit = defineEmits<{ edit: [purchase: Purchase]; remove: [purchase: Purchase] }>()
const itemsStore = useItemsStore()

const totalQty = computed(() => props.rows.reduce((a, p) => a + p.qty, 0))
</script>

<template>
  <EmptyState v-if="!rows.length">No purchases found.</EmptyState>
  <div v-else class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Item</th>
          <th class="num">Qty</th>
          <th><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="p in rows" :key="p.id" :class="{ editing: p.id === editingId }">
          <td class="nowrap">{{ p.date }}</td>
          <td>
            {{ itemsStore.nameOf(p.itemId) }}
            <small v-if="purchaseType(p) === 'Sponsored'" class="ref">Sponsored</small>
          </td>
          <td class="num"><b>{{ formatNumber(p.qty) }}</b></td>
          <td>
            <div class="btns nowrap">
              <button type="button" class="btn ghost sm" @click="emit('edit', p)">Edit</button>
              <button type="button" class="btn danger sm" @click="emit('remove', p)">Delete</button>
            </div>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td colspan="2">Total pieces</td>
          <td class="num">{{ formatNumber(totalQty) }}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>
