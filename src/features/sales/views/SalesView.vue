<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Sale } from '@/core/types'
import { PAYMENT_FILTERS, type PaymentFilter } from '@/core/constants'
import { normalize } from '@/core/utils/format'
import { byDateDesc } from '@/core/utils/sort'
import { useItemsStore, useSalesStore, useUiStore } from '@/stores'
import { useConfirm } from '@/composables/useConfirm'
import SaleForm from '../components/SaleForm.vue'
import SalesTable from '../components/SalesTable.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

const salesStore = useSalesStore()
const itemsStore = useItemsStore()
const ui = useUiStore()
const confirm = useConfirm()

const editing = ref<Sale | null>(null)
const search = ref('')
const payment = ref<PaymentFilter>('All')

const rows = computed(() => {
  const q = normalize(search.value)
  return salesStore.sales
    .filter((s) => payment.value === 'All' || s.paymentMode === payment.value)
    .filter(
      (s) =>
        !q ||
        normalize(itemsStore.nameOf(s.itemId)).includes(q) ||
        normalize(s.customer).includes(q) ||
        normalize(s.person).includes(q) ||
        normalize(s.paymentRef).includes(q),
    )
    .sort(byDateDesc)
})

function onRemove(sale: Sale): void {
  confirm.ask(`Delete sale of ${sale.qty} × ${itemsStore.nameOf(sale.itemId)} on ${sale.date}?`, async () => {
    const result = await salesStore.remove(sale.id)
    if (!result.ok) return ui.notify(result.error, 'error')
    if (editing.value?.id === sale.id) editing.value = null
    ui.notify('Sale deleted')
  })
}
</script>

<template>
  <div class="split-layout">
    <SaleForm :editing="editing" @done="editing = null" />
    <section class="glass panel">
      <div class="toolbar">
        <h2>Sales</h2>
        <SegmentedControl
          v-model="payment"
          :options="PAYMENT_FILTERS"
          name="salesFilter"
          label="Filter by payment"
          size="sm"
        />
        <SearchInput v-model="search" placeholder="Search sales" />
      </div>
      <SalesTable :rows="rows" :editing-id="editing?.id" @edit="editing = $event" @remove="onRemove" />
    </section>
  </div>
  <ConfirmDialog
    :open="confirm.state.open"
    :message="confirm.state.message"
    @confirm="confirm.confirm"
    @cancel="confirm.cancel"
  />
</template>
