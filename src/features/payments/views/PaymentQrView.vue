<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { usePaymentQrStore, useUiStore } from '@/stores'
import { useConfirm } from '@/composables/useConfirm'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

const qr = usePaymentQrStore()
const ui = useUiStore()
const confirm = useConfirm()

const file = ref<File | null>(null)
const preview = ref<string | null>(null)
const label = ref('')
const password = ref('')
const busy = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024

onMounted(() => {
  label.value = qr.info?.label ?? ''
  if (qr.info) void qr.loadImage()
})

function pick(e: Event): void {
  const chosen = (e.target as HTMLInputElement).files?.[0] ?? null
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = null
  file.value = null
  if (!chosen) return
  if (!ALLOWED.includes(chosen.type)) return ui.notify('Choose a PNG, JPG or WebP image of the QR code', 'error')
  if (chosen.size > MAX_BYTES) return ui.notify('The image is too large (max 2 MB)', 'error')
  file.value = chosen
  preview.value = URL.createObjectURL(chosen)
}

function reset(): void {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = null
  file.value = null
  password.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

async function upload(): Promise<void> {
  if (!file.value || !password.value || busy.value) return
  busy.value = true
  const result = await qr.upload(file.value, label.value, password.value)
  busy.value = false
  if (!result.ok) return ui.notify(result.error, 'error')
  reset()
  await qr.loadImage()
  ui.notify('Payment QR saved. It shows on the Sell screen for GPay sales.')
}

function askDelete(): void {
  if (!password.value) return ui.notify('Enter the admin password to delete the QR', 'error')
  confirm.ask('Delete the payment QR? Members will not see a QR on the Sell screen until you upload a new one.', () => {
    void (async () => {
      busy.value = true
      const result = await qr.remove(password.value)
      busy.value = false
      if (!result.ok) return ui.notify(result.error, 'error')
      reset()
      label.value = ''
      ui.notify('Payment QR deleted')
    })()
  })
}
</script>

<template>
  <div class="two-col">
    <section class="glass panel">
      <h2>Current QR</h2>
      <template v-if="qr.info">
        <div class="qr-image small">
          <img v-if="qr.imageUrl" :src="qr.imageUrl" alt="Current payment QR" />
          <p v-else class="note">Loading…</p>
        </div>
        <p v-if="qr.info.label" class="qr-label">{{ qr.info.label }}</p>
        <p class="note">Updated {{ new Date(qr.info.updatedAt).toLocaleString('en-IN') }}</p>
      </template>
      <p v-else class="note">
        No payment QR yet. Upload one, and members can show it to customers on the Sell screen when they choose GPay.
      </p>
    </section>

    <form class="glass panel form" autocomplete="off" @submit.prevent="upload">
      <h2>{{ qr.info ? 'Replace or delete QR' : 'Upload QR' }}</h2>
      <p class="req-note"><span class="req" aria-hidden="true">*</span> Required</p>
      <label class="field">
        <span>QR image (PNG, JPG or WebP, max 2 MB)<span class="req" aria-hidden="true">*</span></span>
        <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" @change="pick" />
      </label>
      <div v-if="preview" class="qr-image small"><img :src="preview" alt="New QR preview" /></div>
      <label class="field">
        UPI ID or name shown under the QR
        <input v-model="label" maxlength="100" placeholder="e.g. temple@okaxis" />
      </label>
      <label class="field">
        <span>Admin password<span class="req" aria-hidden="true">*</span></span>
        <input v-model="password" type="password" autocomplete="off" />
      </label>
      <p class="note">Tip: take a screenshot of the QR from your UPI app (Profile → QR code) and crop it to the code.</p>
      <div class="btns">
        <button type="submit" class="btn primary" :disabled="!file || !password || busy">
          {{ busy ? 'Saving…' : qr.info ? 'Replace QR' : 'Upload QR' }}
        </button>
        <button v-if="qr.info" type="button" class="btn danger" :disabled="busy" @click="askDelete">Delete QR</button>
      </div>
    </form>

    <ConfirmDialog
      :open="confirm.state.open"
      :message="confirm.state.message"
      @confirm="confirm.confirm"
      @cancel="confirm.cancel"
    />
  </div>
</template>
