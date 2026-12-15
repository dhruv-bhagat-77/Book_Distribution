<script setup lang="ts">
import { ref } from 'vue'
import { APP_NAME } from '@/core/constants'
import { useSessionStore } from '@/stores'
import AppIcon from '@/components/ui/AppIcon.vue'
import AdminPanel from '@/features/admin/AdminPanel.vue'

const session = useSessionStore()
const pin = ref('')
const adminMode = ref(false)
const busy = ref(false)
const error = ref('')

const MESSAGES = {
  wrong: "Wrong PIN. The PIN changes every day: ask your group leader for today's PIN.",
  locked: 'Too many wrong tries. Wait 15 minutes and try again.',
  offline: "Can't reach the server. Check your internet connection.",
} as const

async function submit(): Promise<void> {
  if (!pin.value.trim() || busy.value) return
  busy.value = true
  error.value = ''
  const result = await session.unlock(pin.value)
  busy.value = false
  if (result !== 'ok') {
    error.value = MESSAGES[result]
    pin.value = ''
  }
}
</script>

<template>
  <div class="bg-blobs" aria-hidden="true"><span /><span /><span /></div>
  <main class="pin-screen">
    <div class="glass pin-card">
      <span class="logo"><AppIcon name="book" :size="26" /></span>
      <h1>{{ APP_NAME }}</h1>

      <template v-if="session.status === 'loading'">
        <p class="note">Loading stock and sales…</p>
      </template>

      <template v-else-if="session.status === 'error'">
        <p class="hint warn">{{ session.message }}</p>
        <div class="btns">
          <button type="button" class="btn primary" @click="session.start()">Try again</button>
          <button type="button" class="btn ghost" @click="session.lock()">Enter PIN again</button>
        </div>
      </template>

      <template v-else-if="adminMode">
        <AdminPanel />
        <button type="button" class="link-btn" @click="adminMode = false">← Back to PIN entry</button>
      </template>

      <form v-else class="form" @submit.prevent="submit">
        <p class="note">Enter today's PIN. It changes every day at 4:00 AM.</p>
        <p v-if="session.message" class="hint warn">{{ session.message }}</p>
        <label class="field">
          Today's PIN
          <input
            v-model="pin"
            type="password"
            inputmode="numeric"
            autocomplete="off"
            maxlength="20"
            autofocus
            class="pin-input"
            required
          />
        </label>
        <p v-if="error" class="hint warn" role="alert">{{ error }}</p>
        <button type="submit" class="btn primary" :disabled="busy">{{ busy ? 'Checking…' : 'Open' }}</button>
        <button type="button" class="link-btn" @click="adminMode = true">Admin: daily PIN and payment QR</button>
      </form>
    </div>
  </main>
</template>
