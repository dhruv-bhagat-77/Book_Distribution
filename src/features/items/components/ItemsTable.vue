<script setup lang="ts">
import type { Item } from '@/core/types'
import { formatMoney, formatNumber } from '@/core/utils/format'
import { useInventoryStore } from '@/stores'
import EmptyState from '@/components/ui/EmptyState.vue'

defineProps<{ rows: Item[]; editingId?: string }>()
const emit = defineEmits<{ edit: [item: Item]; remove: [item: Item] }>()
const inventory = useInventoryStore()

const stockOf = (id: string) => inventory.lineByItem.get(id)
const isLow = (id: string) => {
  const line = stockOf(id)
  return line ? inventory.isLow(line) : false
}
</script>

<template>
  <EmptyState v-if="!rows.length">No items found.</EmptyState>
  <div v-else class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="num">Price</th>
          <th class="num">Sponsored price</th>
          <th class="num">Stock remaining</th>
          <th><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in rows" :key="item.id" :class="{ editing: item.id === editingId }">
          <td><b>{{ item.name }}</b></td>
          <td class="num">{{ formatMoney(item.price) }}</td>
          <td class="num">{{ item.sponsoredPrice != null ? formatMoney(item.sponsoredPrice) : '—' }}</td>
          <td class="num" :class="{ neg: isLow(item.id) }"><b>{{ formatNumber(stockOf(item.id)?.stock ?? 0) }}</b></td>
          <td>
            <div class="btns nowrap">
              <button type="button" class="btn ghost sm" @click="emit('edit', item)">Edit</button>
              <button type="button" class="btn danger sm" @click="emit('remove', item)">Delete</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
