<script setup lang="ts">
import { ref, watch } from 'vue'
import { formatMoney } from '@/core/utils/format'
import { usePaymentQrStore } from '@/stores'

/** Full-screen QR for the customer to scan, with the amount to pay. */
const props = defineProps<{ open: boolean; amount: number; detail?: string }>()
const emit = defineEmits<{ close: [] }>()

const qr = usePaymentQrStore()
const dialog = ref<HTMLDialogElement | null>(null)
const error = ref('')

watch(
  () => props.open,
  async (open) => {
    const d = dialog.value
    if (!d) return
    if (!open) {
      if (d.open) d.close()
      return
    }
    if (!d.open) d.showModal()
    error.value = ''
    const result = await qr.loadImage()
    if (!result.ok) error.value = result.error
  },
)
</script>

<template>
  <dialog ref="dialog" class="qr-dialog" aria-label="Payment QR" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <div class="qr-sheet">
      <p class="qr-amount">Pay {{ formatMoney(amount) }}</p>
      <p v-if="detail" class="qr-detail">{{ detail }}</p>
      <div class="qr-image">
        <img v-if="qr.imageUrl && !error" :src="qr.imageUrl" alt="Payment QR code" />
        <p v-else-if="error" class="hint warn">{{ error }}</p>
        <p v-else class="note">Loading QR…</p>
      </div>
      <p v-if="qr.info?.label" class="qr-label">{{ qr.info.label }}</p>
      <p class="qr-detail">Scan with GPay, PhonePe, Paytm or any UPI app</p>
      <button type="button" class="btn primary" @click="emit('close')">Done</button>
    </div>
  </dialog>
</template>
