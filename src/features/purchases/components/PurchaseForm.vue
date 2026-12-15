<script setup lang="ts">
import { ref, computed, reactive, watch } from 'vue'
import type { PriceType, Purchase, PurchaseInput } from '@/core/types'
import { PRICE_TYPES } from '@/core/constants'
import { purchaseType, stockLabel, stockOfType } from '@/core/utils/calc'
import { formatNumber, todayISO } from '@/core/utils/format'
import { useInventoryStore, useItemsStore, usePurchasesStore, useUiStore } from '@/stores'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'

const props = defineProps<{ editing: Purchase | null }>()
const emit = defineEmits<{ done: [] }>()

const itemsStore = useItemsStore()
const inventory = useInventoryStore()
const purchasesStore = usePurchasesStore()
const ui = useUiStore()
const saving = ref(false)

const blank = () => ({ itemId: '', qty: null as number | null, priceType: 'Regular' as PriceType, date: todayISO() })
const form = reactive(blank())

watch(
  () => props.editing,
  (p) => {
    if (p) {
      const { itemId, qty, date } = p
      Object.assign(form, { itemId, qty, date, priceType: purchaseType(p) })
    } else Object.assign(form, blank())
  },
  { immediate: true },
)

// Sponsored copies only for items that have a sponsored price
const canSponsor = computed(() => itemsStore.byId.get(form.itemId)?.sponsoredPrice != null)
watch(
  () => form.itemId,
  () => {
    if (form.itemId && !canSponsor.value) form.priceType = 'Regular'
  },
)

// stock of the chosen type now, excluding this purchase when editing it
const current = computed(() => {
  if (!form.itemId) return null
  const stock = inventory.available(form.itemId, form.priceType)
  const e = props.editing
  return e && e.itemId === form.itemId && purchaseType(e) === form.priceType ? stock - e.qty : stock
})

async function submit(): Promise<void> {
  if (saving.value) return
  const input: PurchaseInput = {
    itemId: form.itemId,
    qty: Number(form.qty),
    priceType: form.priceType,
    date: form.date,
  }
  saving.value = true
  const result = await (props.editing ? purchasesStore.update(props.editing.id, input) : purchasesStore.create(input))
  saving.value = false
  if (!result.ok) return ui.notify(result.error, 'error')
  const now = stockOfType(inventory.lineByItem.get(input.itemId), input.priceType)
  const type = input.priceType.toLowerCase()
  ui.notify(
    `${props.editing ? 'Purchase updated' : `Added ${formatNumber(input.qty)} ${type} × ${itemsStore.nameOf(input.itemId)}`} · ${formatNumber(now)} ${type} in stock`,
  )
  Object.assign(form, blank())
  emit('done')
}
</script>

<template>
  <form class="glass panel form" autocomplete="off" @submit.prevent="submit">
    <h2>{{ editing ? 'Edit purchase' : 'Buy stock' }}</h2>
    <p class="req-note"><span class="req" aria-hidden="true">*</span> Required</p>

    <label class="field">
      <span>Item<span class="req" aria-hidden="true">*</span></span>
      <select v-model="form.itemId" required>
        <option value="">Choose item…</option>
        <option v-for="line in inventory.stockLines" :key="line.item.id" :value="line.item.id">
          {{ line.item.name }} · {{ stockLabel(line) }}
        </option>
      </select>
    </label>
    <RouterLink to="/items">
      {{ itemsStore.items.length ? 'New item? Add it under Items →' : 'Add items first →' }}
    </RouterLink>

    <div v-if="canSponsor" class="field">
      Copies
      <SegmentedControl v-model="form.priceType" :options="PRICE_TYPES" name="purchaseType" label="Regular or sponsored copies" />
    </div>

    <label class="field">
      <span>Quantity received<span class="req" aria-hidden="true">*</span></span><input v-model.number="form.qty" type="number" min="1" step="1" required /></label>

    <div v-if="current !== null" class="stock-box">
      <div><small>{{ form.priceType }} in stock now</small><b>{{ formatNumber(current) }}</b></div>
      <div><small>After this purchase</small><b>{{ formatNumber(current + (Number(form.qty) || 0)) }}</b></div>
    </div>

    <label class="field">
      <span>Date<span class="req" aria-hidden="true">*</span></span><input v-model="form.date" type="date" required /></label>

    <div class="btns">
      <button type="submit" class="btn primary" :disabled="saving">{{ editing ? 'Save changes' : 'Add stock' }}</button>
      <button v-if="editing" type="button" class="btn ghost" @click="emit('done')">Cancel</button>
    </div>
  </form>
</template>
