<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import type { Item, ItemInput } from '@/core/types'
import { useItemsStore, useUiStore } from '@/stores'

const props = defineProps<{ editing: Item | null }>()
const emit = defineEmits<{ done: [] }>()

const itemsStore = useItemsStore()
const ui = useUiStore()
const saving = ref(false)

const blank = () => ({ name: '', price: null as number | null, sponsoredPrice: null as number | null })
const form = reactive(blank())
const reset = () => Object.assign(form, blank())

watch(
  () => props.editing,
  (item) =>
    item ? Object.assign(form, { name: item.name, price: item.price, sponsoredPrice: item.sponsoredPrice }) : reset(),
  { immediate: true },
)

async function submit(): Promise<void> {
  if (saving.value) return
  const sponsored = form.sponsoredPrice as number | string | null
  const input: ItemInput = {
    name: form.name,
    price: Number(form.price),
    sponsoredPrice: sponsored === null || sponsored === '' ? null : Number(sponsored),
  }
  saving.value = true
  const result = await (props.editing ? itemsStore.update(props.editing.id, input) : itemsStore.create(input))
  saving.value = false
  if (!result.ok) return ui.notify(result.error, 'error')
  ui.notify(props.editing ? 'Item updated' : 'Item added')
  reset()
  emit('done')
}
</script>

<template>
  <form class="glass panel form" autocomplete="off" @submit.prevent="submit">
    <h2>{{ editing ? 'Edit item' : 'Add item' }}</h2>
    <p class="req-note"><span class="req" aria-hidden="true">*</span> Required</p>
    <label class="field">
      <span>Book / item name<span class="req" aria-hidden="true">*</span></span><input v-model="form.name" placeholder="e.g. Bhagavad Gita (Marathi)" required /></label>
    <div class="row2">
      <label class="field">
        <span>Price<span class="req" aria-hidden="true">*</span></span><input v-model.number="form.price" type="number" min="0" step="1" inputmode="numeric" required /></label>
      <label class="field">
        Sponsored price (optional)
        <input v-model.number="form.sponsoredPrice" type="number" min="0" step="1" inputmode="numeric" placeholder="Not sponsored" />
      </label>
    </div>
    <div class="btns">
      <button type="submit" class="btn primary" :disabled="saving">{{ editing ? 'Save changes' : 'Add item' }}</button>
      <button v-if="editing" type="button" class="btn ghost" @click="emit('done')">Cancel</button>
    </div>
    <p class="note">
      If a sponsored price is set, you can pick Regular or Sponsored when selling. Stock starts at 0: add it under Buy
      stock.
    </p>
  </form>
</template>
