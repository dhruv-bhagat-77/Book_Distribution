<script setup lang="ts">
import { ref } from 'vue'
import type { DayPin } from '@/core/services/api.client'

/** Today's and tomorrow's PIN with Share / Copy, for the admin to send to members. */
defineProps<{ today: DayPin; tomorrow: DayPin }>()

const copied = ref('')
const error = ref('')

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
</script>

<template>
  <div class="stack">
    <div v-for="(p, i) in [today, tomorrow]" :key="p.date" class="pin-day" :class="{ next: i === 1 }">
      <small>{{ i === 0 ? 'Today' : 'Tomorrow' }} · {{ dayLabel(p) }}</small>
      <b class="pin-code">{{ p.pin }}</b>
      <span class="note">Valid {{ when(p.validFrom) }} to {{ when(p.validUntil) }}</span>
      <div class="btns">
        <button type="button" class="btn primary sm" @click="share(p)">Share</button>
        <button type="button" class="btn ghost sm" @click="copy(p)">{{ copied === p.date ? 'Copied ✓' : 'Copy' }}</button>
      </div>
    </div>
    <p v-if="error" class="hint warn" role="alert">{{ error }}</p>
  </div>
</template>
