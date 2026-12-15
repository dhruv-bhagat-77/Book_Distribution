<script setup lang="ts">
import { ref, computed, nextTick, reactive, watch } from 'vue'
import type { PaymentMode, PriceType, Sale, SaleInput } from '@/core/types'
import { PAYMENT_MODES, PRICE_TYPES } from '@/core/constants'
import { lineTotal, priceFor, stockLabel, stockOfType } from '@/core/utils/calc'
import { formatMoney, formatNumber, todayISO } from '@/core/utils/format'
import { useInventoryStore, useItemsStore, usePaymentQrStore, useSalesStore, useUiStore } from '@/stores'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import PaymentQrDialog from '@/features/payments/components/PaymentQrDialog.vue'
import { usePeople } from '@/composables/usePeople'

const props = defineProps<{ editing: Sale | null }>()
const emit = defineEmits<{ done: [] }>()

const itemsStore = useItemsStore()
const inventory = useInventoryStore()
const salesStore = useSalesStore()
const ui = useUiStore()
const saving = ref(false)
const people = usePeople()
const paymentQr = usePaymentQrStore()
const qrOpen = ref(false)

const blank = (paymentMode: PaymentMode = 'Cash') => ({
  itemId: '',
  qty: null as number | null,
  priceType: 'Regular' as PriceType,
  unitPrice: null as number | null,
  customer: '',
  person: ui.lastPerson,
  paymentMode,
  paymentRef: '',
  date: todayISO(),
})
const form = reactive(blank())

const selectedItem = computed(() => itemsStore.byId.get(form.itemId) ?? null)
const canSponsor = computed(() => selectedItem.value?.sponsoredPrice != null)

// while loading a sale for editing, keep its saved price
let hydrating = false
watch(
  () => props.editing,
  async (sale) => {
    hydrating = true
    if (sale) {
      const { itemId, qty, priceType, unitPrice, customer, paymentMode, paymentRef, date } = sale
      const person = sale.person ?? ''
      Object.assign(form, { itemId, qty, priceType, unitPrice, customer, person, paymentMode, paymentRef, date })
    } else Object.assign(form, blank(form.paymentMode))
    await nextTick()
    hydrating = false
  },
  { immediate: true },
)

// choosing an item or Regular/Sponsored fills in the price
watch([() => form.itemId, () => form.priceType], () => {
  const item = selectedItem.value
  if (hydrating || !item) return
  if (!canSponsor.value) form.priceType = 'Regular'
  form.unitPrice = priceFor(item, form.priceType)
})

const priceLabel = (type: PriceType): string => {
  const item = selectedItem.value
  return item ? `${type} ${formatMoney(priceFor(item, type)).replace('.00', '')}` : type
}

const total = computed(() => lineTotal(Number(form.qty) || 0, Number(form.unitPrice) || 0))
const qrDetail = computed(() =>
  selectedItem.value && Number(form.qty) > 0 ? `${formatNumber(Number(form.qty))} × ${selectedItem.value.name}` : '',
)
// stock of the chosen type: sponsored sales use sponsored copies, regular sales regular copies
const available = computed(() =>
  form.itemId ? inventory.available(form.itemId, form.priceType, props.editing?.id) : null,
)
const overStock = computed(() => available.value !== null && Number(form.qty) > available.value)

async function submit(): Promise<void> {
  if (saving.value) return
  const input: SaleInput = {
    itemId: form.itemId,
    qty: Number(form.qty),
    priceType: form.priceType,
    unitPrice: Number(form.unitPrice),
    customer: form.customer,
    person: form.person,
    paymentMode: form.paymentMode,
    paymentRef: form.paymentRef,
    date: form.date,
  }
  saving.value = true
  const result = await (props.editing ? salesStore.update(props.editing.id, input) : salesStore.create(input))
  saving.value = false
  if (!result.ok) return ui.notify(result.error, 'error')
  ui.lastPerson = input.person.trim()
  const left = stockOfType(inventory.lineByItem.get(input.itemId), input.priceType)
  ui.notify(
    `${props.editing ? 'Sale updated' : `Sold · ${formatMoney(total.value)} · ${input.paymentMode}`} · ${formatNumber(left)} ${input.priceType.toLowerCase()} left`,
  )
  Object.assign(form, blank(form.paymentMode)) // keep last payment mode for quick repeat sales
  emit('done')
}
</script>

<template>
  <form class="glass panel form" autocomplete="off" @submit.prevent="submit">
    <h2>{{ editing ? 'Edit sale' : 'New sale' }}</h2>
    <p class="req-note"><span class="req" aria-hidden="true">*</span> Required</p>

    <label class="field">
      <span>Book / item<span class="req" aria-hidden="true">*</span></span>
      <select v-model="form.itemId" required>
        <option value="">Choose item…</option>
        <option v-for="line in inventory.stockLines" :key="line.item.id" :value="line.item.id">
          {{ line.item.name }} · {{ stockLabel(line) }}
        </option>
      </select>
    </label>
    <RouterLink v-if="!itemsStore.items.length" to="/items">Add items first →</RouterLink>

    <div v-if="canSponsor" class="field">
      Price
      <div class="seg" role="radiogroup" aria-label="Price">
        <label
          v-for="t in PRICE_TYPES"
          :key="t"
          class="seg-opt"
          :class="[`tone-${t.toLowerCase()}`, { on: form.priceType === t }]"
        >
          <input v-model="form.priceType" type="radio" name="priceType" :value="t" />{{ priceLabel(t) }}
        </label>
      </div>
    </div>

    <div class="row2">
      <label class="field">
        <span>Quantity<span class="req" aria-hidden="true">*</span></span><input v-model.number="form.qty" type="number" min="1" step="1" required /></label>
      <label class="field">
        <span>Price / piece<span class="req" aria-hidden="true">*</span></span><input v-model.number="form.unitPrice" type="number" min="0" step="0.01" required />
      </label>
    </div>

    <div v-if="available !== null" class="stock-box" :class="{ warn: overStock }">
      <div><small>{{ form.priceType }} in stock now</small><b>{{ formatNumber(available) }}</b></div>
      <div><small>Remaining after sale</small><b>{{ formatNumber(available - (Number(form.qty) || 0)) }}</b></div>
    </div>
    <p v-if="overStock && available !== null" class="hint warn">
      Only {{ formatNumber(available) }} {{ form.priceType.toLowerCase() }} copies in stock for this item.
    </p>

    <div class="field">
      Payment
      <SegmentedControl v-model="form.paymentMode" :options="PAYMENT_MODES" name="paymentMode" label="Payment mode" />
    </div>
    <template v-if="form.paymentMode === 'GPay'">
      <button v-if="paymentQr.info" type="button" class="btn ghost qr-show" @click="qrOpen = true">
        Show payment QR{{ total > 0 ? ` · ${formatMoney(total)}` : '' }}
      </button>
      <p v-else class="note">No payment QR yet. An admin can add one under Admin → Payment QR.</p>
      <label class="field">
        GPay / UPI reference (optional)<input v-model="form.paymentRef" placeholder="Transaction ID" />
      </label>
    </template>

    <div class="row2">
      <label class="field">
        <span>Person (who sold)<span class="req" aria-hidden="true">*</span></span>
        <input v-model="form.person" list="people-list" placeholder="Your name" required />
      </label>
      <label class="field">Customer / place<input v-model="form.customer" /></label>
    </div>
    <datalist id="people-list"><option v-for="p in people" :key="p" :value="p" /></datalist>
    <label class="field">
      <span>Date<span class="req" aria-hidden="true">*</span></span><input v-model="form.date" type="date" required /></label>

    <div class="total"><span>Total (qty × price)</span><b>{{ formatMoney(total) }}</b></div>

    <PaymentQrDialog :open="qrOpen" :amount="total" :detail="qrDetail" @close="qrOpen = false" />

    <div class="btns">
      <button type="submit" class="btn primary" :disabled="overStock || saving">{{ editing ? 'Save changes' : 'Add sale' }}</button>
      <button v-if="editing" type="button" class="btn ghost" @click="emit('done')">Cancel</button>
    </div>
  </form>
</template>
