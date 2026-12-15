<script setup lang="ts">
import { computed, ref } from 'vue'
import type { StockReturn } from '@/core/types'
import { normalize } from '@/core/utils/format'
import { byDateDesc } from '@/core/utils/sort'
import { useItemsStore, useReturnsStore, useUiStore } from '@/stores'
import { useConfirm } from '@/composables/useConfirm'
import ReturnForm from '../components/ReturnForm.vue'
import ReturnsTable from '../components/ReturnsTable.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

const returnsStore = useReturnsStore()
const itemsStore = useItemsStore()
const ui = useUiStore()
const confirm = useConfirm()

const editing = ref<StockReturn | null>(null)
const search = ref('')

const rows = computed(() => {
  const q = normalize(search.value)
  return returnsStore.returns
    .filter((r) => !q || normalize(`${itemsStore.nameOf(r.itemId)} ${r.note}`).includes(q))
    .sort(byDateDesc)
})

function onRemove(r: StockReturn): void {
  confirm.ask(
    `Delete the return of ${r.qty} × ${itemsStore.nameOf(r.itemId)} on ${r.date}? The copies go back into stock.`,
    async () => {
      const result = await returnsStore.remove(r.id)
      if (!result.ok) return ui.notify(result.error, 'error')
      if (editing.value?.id === r.id) editing.value = null
      ui.notify('Return deleted · copies back in stock')
    },
  )
}
</script>

<template>
  <div class="split-layout">
    <ReturnForm :editing="editing" @done="editing = null" />
    <section class="glass panel">
      <div class="toolbar">
        <h2>Returns</h2>
        <SearchInput v-model="search" placeholder="Search returns" />
      </div>
      <ReturnsTable :rows="rows" :editing-id="editing?.id" @edit="editing = $event" @remove="onRemove" />
    </section>
  </div>
  <ConfirmDialog
    :open="confirm.state.open"
    :message="confirm.state.message"
    @confirm="confirm.confirm"
    @cancel="confirm.cancel"
  />
</template>
