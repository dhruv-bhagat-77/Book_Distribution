<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { fetchDailyPins, type DayPin } from '@/core/services/api.client'

/** Admin only: shows today's and tomorrow's PIN (after the admin password) to share with members. */
const password = ref('')
const busy = ref(false)
const error = ref('')
const pins = ref<{ today: DayPin; tomorrow: DayPin } | null>(null)
const copied = ref('')

const MESSAGES = {
  wrong: 'Wrong admin password.',
  locked: 'Too many wrong tries. Wait 15 minutes and try again.',
  offline: "Can't reach the server. Check your internet connection.",
} as const

async function show(): Promise<void> {
  if (!password.value || busy.value) return
  busy.value = true
  error.value = ''
  const result = await fetchDailyPins(password.value)
  busy.value = false
  password.value = '' // never kept
  if (typeof result === 'string') error.value = MESSAGES[result]
  else pins.value = result
}

const IST = 'Asia/Kolkata'
const when = (ms: number): string =>
  new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: IST })
const dayLabel = (p: DayPin): string =>
  new Date(p.validFrom).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: IST })
const shareText = (p: DayPin): string =>
  `Book distribution PIN for ${dayLabel(p)}: ${p.pin}\nValid ${when(p.validFrom)} to ${when(p.validUntil)}`

async function copy(p: DayPin): Promise<void> {
  try {
    await navigator.clipboard.writeText(shareText(p))
    copied.value = p.date
    setTimeout(() => (copied.value = ''), 2000)
  } catch {
    error.value = "Copying isn't available here. Select the PIN and copy it."
  }
}

/** Phone share sheet (WhatsApp etc.); copies instead where sharing isn't available. */
async function share(p: DayPin): Promise<void> {
  if (!navigator.share) return copy(p)
  try {
    await navigator.share({ text: shareText(p) })
  } catch {
    // share sheet closed
  }
}

function hide(): void {
  pins.value = null
  password.value = ''
}

onBeforeUnmount(hide)
</script>

<template>
  <form v-if="!pins" class="form" autocomplete="off" @submit.prevent="show">
    <p class="note">Enter the admin password to see today's and tomorrow's PIN.</p>
    <label class="field">
      <span>Admin password<span class="req" aria-hidden="true">*</span></span>
      <input v-model="password" type="password" autocomplete="off" required />
    </label>
    <p v-if="error" class="hint warn" role="alert">{{ error }}</p>
    <button type="submit" class="btn primary" :disabled="busy">{{ busy ? 'Checking…' : 'Show PINs' }}</button>
  </form>

  <div v-else class="stack">
    <div v-for="(p, i) in [pins.today, pins.tomorrow]" :key="p.date" class="pin-day" :class="{ next: i === 1 }">
      <small>{{ i === 0 ? 'Today' : 'Tomorrow' }} · {{ dayLabel(p) }}</small>
      <b class="pin-code">{{ p.pin }}</b>
      <span class="note">Valid {{ when(p.validFrom) }} to {{ when(p.validUntil) }}</span>
      <div class="btns">
        <button type="button" class="btn primary sm" @click="share(p)">Share</button>
        <button type="button" class="btn ghost sm" @click="copy(p)">{{ copied === p.date ? 'Copied ✓' : 'Copy' }}</button>
      </div>
    </div>
    <p v-if="error" class="hint warn" role="alert">{{ error }}</p>
    <button type="button" class="btn ghost" @click="hide">Hide PINs</button>
  </div>
</template>
