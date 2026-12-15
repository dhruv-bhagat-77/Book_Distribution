<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { fetchDailyPins, type DayPin } from '@/core/services/api.client'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import DailyPins from './components/DailyPins.vue'
import PaymentQrManager from './components/PaymentQrManager.vue'

/**
 * Admin area, opened with the admin password: today's/tomorrow's PIN and the payment QR.
 * Used on the PIN screen and on the Admin page. The password stays in memory only while
 * the area is open, never on the device.
 */
const password = ref('')
const unlockedWith = ref('')
const busy = ref(false)
const error = ref('')
const pins = ref<{ today: DayPin; tomorrow: DayPin } | null>(null)

const SECTIONS = ['Daily PIN', 'Payment QR'] as const
const section = ref<(typeof SECTIONS)[number]>('Daily PIN')

const MESSAGES = {
  wrong: 'Wrong admin password.',
  locked: 'Too many wrong tries. Wait 15 minutes and try again.',
  offline: "Can't reach the server. Check your internet connection.",
} as const

async function open(): Promise<void> {
  if (!password.value || busy.value) return
  busy.value = true
  error.value = ''
  const result = await fetchDailyPins(password.value)
  busy.value = false
  if (typeof result === 'string') {
    error.value = MESSAGES[result]
    password.value = ''
    return
  }
  pins.value = result
  unlockedWith.value = password.value
  password.value = ''
}

function close(): void {
  pins.value = null
  unlockedWith.value = ''
  password.value = ''
  section.value = 'Daily PIN'
}

onBeforeUnmount(close)
</script>

<template>
  <form v-if="!pins" class="form" autocomplete="off" @submit.prevent="open">
    <p class="note">Admin only: enter the admin password to see the daily PIN and manage the payment QR.</p>
    <label class="field">
      <span>Admin password<span class="req" aria-hidden="true">*</span></span>
      <input v-model="password" type="password" autocomplete="off" required />
    </label>
    <p v-if="error" class="hint warn" role="alert">{{ error }}</p>
    <button type="submit" class="btn primary" :disabled="busy">{{ busy ? 'Checking…' : 'Open admin' }}</button>
  </form>

  <div v-else class="stack">
    <SegmentedControl v-model="section" :options="SECTIONS" name="adminSection" label="Admin section" />
    <DailyPins v-if="section === 'Daily PIN'" :today="pins.today" :tomorrow="pins.tomorrow" />
    <PaymentQrManager v-else :password="unlockedWith" />
    <button type="button" class="btn ghost" @click="close">Close admin</button>
  </div>
</template>
