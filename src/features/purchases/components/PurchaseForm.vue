<script setup lang="ts">
import { ref, computed, reactive, watch } from 'vue'
import type { Purchase, PurchaseInput } from '@/core/types'
import { formatNumber, todayISO } from '@/core/utils/format'
import { useInventoryStore, useItemsStore, usePurchasesStore, useUiStore } from '@/stores'

const props = defineProps<{ editing: Purchase | null }>()
const emit = defineEmits<{ done: [] }>()

const itemsStore = useItemsStore()
const inventory = useInventoryStore()
const purchasesStore = usePurchasesStore()
const ui = useUiStore()
const saving = ref(false)

const blank = () => ({ itemId: '', qty: null as number | null, date: todayISO() })
const form = reactive(blank())

watch(
  () => props.editing,
  (p) => {
    if (p) {
      const { itemId, qty, date } = p
      Object.assign(form, { itemId, qty, date })
    } else Object.assign(form, blank())
  },
  { immediate: true },
)

// stock now, excluding this purchase when editing it
const current = computed(() => {
  if (!form.itemId) return null
  const stock = inventory.available(form.itemId)
  return props.editing && props.editing.itemId === form.itemId ? stock - props.editing.qty : stock
})

async function submit(): Promise<void> {
  if (saving.value) return
  const input: PurchaseInput = {
    itemId: form.itemId,
    qty: Number(form.qty),
    date: form.date,
  }
  saving.value = true
  const result = await (props.editing ? purchasesStore.update(props.editing.id, input) : purchasesStore.create(input))
  saving.value = false
  if (!result.ok) return ui.notify(result.error, 'error')
  const now = inventory.lineByItem.get(input.itemId)?.stock ?? 0
  ui.notify(
    `${props.editing ? 'Purchase updated' : `Added ${formatNumber(input.qty)} × ${itemsStore.nameOf(input.itemId)}`} · ${formatNumber(now)} in stock`,
  )
  Object.assign(form, blank())
  emit('done')
}
</script>

<template>
  <form class="glass panel form" autocomplete="off" @submit.prevent="submit">
    <h2>{{ editing ? 'Edit purchase' : 'Buy stock' }}</h2>

    <label class="field">
      Item
      <select v-model="form.itemId" required>
        <option value="">Choose item…</option>
        <option v-for="line in inventory.stockLines" :key="line.item.id" :value="line.item.id">
          {{ line.item.name }} · {{ formatNumber(line.stock) }} in stock
        </option>
      </select>
    </label>
    <RouterLink to="/items">
      {{ itemsStore.items.length ? 'New item? Add it under Items →' : 'Add items first →' }}
    </RouterLink>

    <label class="field">Quantity received<input v-model.number="form.qty" type="number" min="1" step="1" required /></label>

    <div v-if="current !== null" class="stock-box">
      <div><small>In stock now</small><b>{{ formatNumber(current) }}</b></div>
      <div><small>After this purchase</small><b>{{ formatNumber(current + (Number(form.qty) || 0)) }}</b></div>
    </div>

    <label class="field">Date<input v-model="form.date" type="date" required /></label>

    <div class="btns">
      <button type="submit" class="btn primary" :disabled="saving">{{ editing ? 'Save changes' : 'Add stock' }}</button>
      <button v-if="editing" type="button" class="btn ghost" @click="emit('done')">Cancel</button>
    </div>
  </form>
</template>
