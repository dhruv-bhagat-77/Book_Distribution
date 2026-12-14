<script setup lang="ts">
import { ref } from 'vue'
import { APP_NAME } from '@/core/constants'
import { useSessionStore } from '@/stores'
import AppIcon from '@/components/ui/AppIcon.vue'

const session = useSessionStore()
const pin = ref('')
const busy = ref(false)
const error = ref('')

const MESSAGES = {
  wrong: 'Wrong PIN. Ask your group leader for the current PIN.',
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

      <form v-else class="form" @submit.prevent="submit">
        <p class="note">Enter the group PIN. You only need to do this once on this device.</p>
        <p v-if="session.message" class="hint warn">{{ session.message }}</p>
        <label class="field">
          Group PIN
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
      </form>
    </div>
  </main>
</template>
