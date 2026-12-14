<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Item } from '@/core/types'
import { normalize } from '@/core/utils/format'
import { useItemsStore, useUiStore } from '@/stores'
import { useConfirm } from '@/composables/useConfirm'
import ItemForm from '../components/ItemForm.vue'
import ItemsTable from '../components/ItemsTable.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

const itemsStore = useItemsStore()
const ui = useUiStore()
const confirm = useConfirm()

const editing = ref<Item | null>(null)
const search = ref('')
const rows = computed(() => itemsStore.sorted.filter((i) => normalize(i.name).includes(normalize(search.value))))

function onRemove(item: Item): void {
  confirm.ask(`Delete item “${item.name}”?`, async () => {
    const result = await itemsStore.remove(item.id)
    if (!result.ok) return ui.notify(result.error, 'error')
    if (editing.value?.id === item.id) editing.value = null
    ui.notify('Item deleted')
  })
}
</script>

<template>
  <div class="split-layout">
    <ItemForm :editing="editing" @done="editing = null" />
    <section class="glass panel">
      <div class="toolbar">
        <h2>Items</h2>
        <SearchInput v-model="search" placeholder="Search items" />
      </div>
      <ItemsTable :rows="rows" :editing-id="editing?.id" @edit="editing = $event" @remove="onRemove" />
    </section>
  </div>
  <ConfirmDialog
    :open="confirm.state.open"
    :message="confirm.state.message"
    @confirm="confirm.confirm"
    @cancel="confirm.cancel"
  />
</template>
