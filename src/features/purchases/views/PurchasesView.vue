<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Purchase } from '@/core/types'
import { normalize } from '@/core/utils/format'
import { byDateDesc } from '@/core/utils/sort'
import { useItemsStore, usePurchasesStore, useUiStore } from '@/stores'
import { useConfirm } from '@/composables/useConfirm'
import PurchaseForm from '../components/PurchaseForm.vue'
import PurchasesTable from '../components/PurchasesTable.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

const purchasesStore = usePurchasesStore()
const itemsStore = useItemsStore()
const ui = useUiStore()
const confirm = useConfirm()

const editing = ref<Purchase | null>(null)
const search = ref('')

const rows = computed(() => {
  const q = normalize(search.value)
  return purchasesStore.purchases
    .filter((p) => !q || normalize(itemsStore.nameOf(p.itemId)).includes(q))
    .sort(byDateDesc)
})

function onRemove(p: Purchase): void {
  confirm.ask(`Delete purchase of ${p.qty} × ${itemsStore.nameOf(p.itemId)} on ${p.date}?`, async () => {
    const result = await purchasesStore.remove(p.id)
    if (!result.ok) return ui.notify(result.error, 'error')
    if (editing.value?.id === p.id) editing.value = null
    ui.notify('Purchase deleted')
  })
}
</script>

<template>
  <div class="split-layout">
    <PurchaseForm :editing="editing" @done="editing = null" />
    <section class="glass panel">
      <div class="toolbar">
        <h2>Purchases</h2>
        <SearchInput v-model="search" placeholder="Search purchases" />
      </div>
      <PurchasesTable :rows="rows" :editing-id="editing?.id" @edit="editing = $event" @remove="onRemove" />
    </section>
  </div>
  <ConfirmDialog
    :open="confirm.state.open"
    :message="confirm.state.message"
    @confirm="confirm.confirm"
    @cancel="confirm.cancel"
  />
</template>
