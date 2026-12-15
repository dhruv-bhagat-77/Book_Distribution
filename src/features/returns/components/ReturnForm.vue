<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { PriceType, StockReturn, StockReturnInput } from '@/core/types'
import { PRICE_TYPES } from '@/core/constants'
import { stockLabel, stockOfType } from '@/core/utils/calc'
import { formatNumber, todayISO } from '@/core/utils/format'
import { useInventoryStore, useItemsStore, useReturnsStore, useUiStore } from '@/stores'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'

const props = defineProps<{ editing: StockReturn | null }>()
const emit = defineEmits<{ done: [] }>()

const itemsStore = useItemsStore()
const inventory = useInventoryStore()
const returnsStore = useReturnsStore()
const ui = useUiStore()
const saving = ref(false)

const blank = () => ({
  itemId: '',
  qty: null as number | null,
  priceType: 'Regular' as PriceType,
  note: '',
  date: todayISO(),
})
const form = reactive(blank())

watch(
  () => props.editing,
  (r) => {
    if (r) {
      const { itemId, qty, priceType, note, date } = r
      Object.assign(form, { itemId, qty, priceType, note, date })
    } else Object.assign(form, blank())
  },
  { immediate: true },
)

// Sponsored copies only for items that have a sponsored price (or already have sponsored stock)
const canSponsor = computed(() => {
  const line = inventory.lineByItem.get(form.itemId)
  return itemsStore.byId.get(form.itemId)?.sponsoredPrice != null || (line?.sponsored.bought ?? 0) > 0
})
watch(
  () => form.itemId,
  () => {
    if (form.itemId && !canSponsor.value) form.priceType = 'Regular'
  },
)

// stock of the chosen type, ignoring this return while editing it
const available = computed(() =>
  form.itemId ? inventory.available(form.itemId, form.priceType, undefined, props.editing?.id) : null,
)
const overStock = computed(() => available.value !== null && Number(form.qty) > available.value)

async function submit(): Promise<void> {
  if (saving.value) return
  const input: StockReturnInput = {
    itemId: form.itemId,
    qty: Number(form.qty),
    priceType: form.priceType,
    note: form.note,
    date: form.date,
  }
  saving.value = true
  const result = await (props.editing ? returnsStore.update(props.editing.id, input) : returnsStore.create(input))
  saving.value = false
  if (!result.ok) return ui.notify(result.error, 'error')
  const left = stockOfType(inventory.lineByItem.get(input.itemId), input.priceType)
  const type = input.priceType.toLowerCase()
  ui.notify(
    `${props.editing ? 'Return updated' : `Returned ${formatNumber(input.qty)} ${type} × ${itemsStore.nameOf(input.itemId)}`} · ${formatNumber(left)} ${type} left`,
  )
  Object.assign(form, blank())
  emit('done')
}
</script>

<template>
  <form class="glass panel form" autocomplete="off" @submit.prevent="submit">
    <h2>{{ editing ? 'Edit return' : 'Return stock' }}</h2>
    <p class="req-note"><span class="req" aria-hidden="true">*</span> Required</p>
    <p class="note">Unsold books given back to the supplier or temple. Stock goes down by the quantity returned.</p>

    <label class="field">
      <span>Item<span class="req" aria-hidden="true">*</span></span>
      <select v-model="form.itemId" required>
        <option value="">Choose item…</option>
        <option v-for="line in inventory.stockLines" :key="line.item.id" :value="line.item.id">
          {{ line.item.name }} · {{ stockLabel(line) }}
        </option>
      </select>
    </label>

    <div v-if="canSponsor" class="field">
      Copies
      <SegmentedControl v-model="form.priceType" :options="PRICE_TYPES" name="returnType" label="Regular or sponsored copies" />
    </div>

    <label class="field">
      <span>Quantity returned<span class="req" aria-hidden="true">*</span></span>
      <input v-model.number="form.qty" type="number" min="1" step="1" required />
    </label>

    <div v-if="available !== null" class="stock-box" :class="{ warn: overStock }">
      <div><small>{{ form.priceType }} in stock now</small><b>{{ formatNumber(available) }}</b></div>
      <div><small>After this return</small><b>{{ formatNumber(available - (Number(form.qty) || 0)) }}</b></div>
    </div>
    <p v-if="overStock && available !== null" class="hint warn">
      Only {{ formatNumber(available) }} {{ form.priceType.toLowerCase() }} copies in stock to return.
    </p>

    <label class="field">
      Returned to / reason
      <input v-model="form.note" maxlength="200" placeholder="e.g. Temple book store, damaged copies" />
    </label>

    <label class="field">
      <span>Date<span class="req" aria-hidden="true">*</span></span>
      <input v-model="form.date" type="date" required />
    </label>

    <div class="btns">
      <button type="submit" class="btn primary" :disabled="overStock || saving">
        {{ saving ? 'Saving…' : editing ? 'Save changes' : 'Submit return' }}
      </button>
      <button v-if="editing" type="button" class="btn ghost" @click="emit('done')">Cancel</button>
    </div>
  </form>
</template>
