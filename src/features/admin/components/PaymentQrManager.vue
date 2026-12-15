<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { api, errorMessage } from '@/core/services/api.client'
import { usePaymentQrStore } from '@/stores'
import { useConfirm } from '@/composables/useConfirm'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

/** Admin: see, upload, replace or delete the payment QR. The admin password was checked by AdminPanel. */
const props = defineProps<{ password: string }>()

const qrStore = usePaymentQrStore()
const confirm = useConfirm()

const current = ref<{ url: string; label: string; updatedAt: number } | null>(null)
const loading = ref(true)
const file = ref<File | null>(null)
const preview = ref<string | null>(null)
const label = ref('')
const busy = ref(false)
const message = ref<{ text: string; error: boolean } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024

const say = (text: string, error = false): void => {
  message.value = { text, error }
}

function setCurrent(next: typeof current.value): void {
  if (current.value) URL.revokeObjectURL(current.value.url)
  current.value = next
}

async function loadCurrent(): Promise<void> {
  loading.value = true
  try {
    setCurrent(await api.adminQrImage(props.password))
    label.value = current.value?.label ?? ''
  } catch (e) {
    say(errorMessage(e), true)
  }
  loading.value = false
}

function dropPreview(): void {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = null
  file.value = null
}

function clearPick(): void {
  dropPreview()
  if (fileInput.value) fileInput.value.value = ''
}

function pick(e: Event): void {
  const chosen = (e.target as HTMLInputElement).files?.[0] ?? null
  dropPreview() // keep the chosen file in the input
  message.value = null
  if (!chosen) return
  if (!ALLOWED.includes(chosen.type)) return say('Choose a PNG, JPG or WebP image of the QR code', true)
  if (chosen.size > MAX_BYTES) return say('The image is too large (max 2 MB)', true)
  file.value = chosen
  preview.value = URL.createObjectURL(chosen)
}

async function upload(): Promise<void> {
  if (!file.value || busy.value) return
  busy.value = true
  const result = await qrStore.upload(file.value, label.value, props.password)
  busy.value = false
  if (!result.ok) return say(result.error, true)
  clearPick()
  await loadCurrent()
  say('Payment QR saved. Members see it on the Sell screen for GPay sales.')
}

function askDelete(): void {
  confirm.ask('Delete the payment QR? Members will not see a QR on the Sell screen until you upload a new one.', () => {
    void (async () => {
      busy.value = true
      const result = await qrStore.remove(props.password)
      busy.value = false
      if (!result.ok) return say(result.error, true)
      setCurrent(null)
      label.value = ''
      say('Payment QR deleted.')
    })()
  })
}

onMounted(loadCurrent)
onBeforeUnmount(() => {
  setCurrent(null)
  clearPick()
})
</script>

<template>
  <div class="stack">
    <p v-if="loading" class="note">Loading…</p>
    <template v-else-if="current">
      <div class="qr-image small"><img :src="current.url" alt="Current payment QR" /></div>
      <p v-if="current.label" class="qr-label">{{ current.label }}</p>
      <p class="note">Updated {{ new Date(current.updatedAt).toLocaleString('en-IN') }}</p>
    </template>
    <p v-else class="note">
      No payment QR yet. Upload one, and members can show it to customers on the Sell screen when they choose GPay.
    </p>

    <form class="form" autocomplete="off" @submit.prevent="upload">
      <label class="field">
        <span>{{ current ? 'New QR image' : 'QR image' }} (PNG, JPG or WebP, max 2 MB)<span class="req" aria-hidden="true">*</span></span>
        <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" @change="pick" />
      </label>
      <div v-if="preview" class="qr-image small"><img :src="preview" alt="New QR preview" /></div>
      <label class="field">
        UPI ID or name shown under the QR
        <input v-model="label" maxlength="100" placeholder="e.g. temple@okaxis" />
      </label>
      <p class="note">Tip: in GPay open Profile → your QR code, take a screenshot and crop it to the code.</p>
      <p v-if="message" class="hint" :class="{ warn: message.error }" role="status">{{ message.text }}</p>
      <div class="btns">
        <button type="submit" class="btn primary" :disabled="!file || busy">
          {{ busy ? 'Saving…' : current ? 'Replace QR' : 'Upload QR' }}
        </button>
        <button v-if="current" type="button" class="btn danger" :disabled="busy" @click="askDelete">Delete QR</button>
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
