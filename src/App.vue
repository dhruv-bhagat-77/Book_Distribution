<script setup lang="ts">
import { onMounted } from 'vue'
import { useSessionStore } from '@/stores'
import PinScreen from '@/features/session/PinScreen.vue'

const session = useSessionStore()
onMounted(() => void session.start())
</script>

<template>
  <RouterView v-if="session.status === 'ready'" />
  <PinScreen v-else />
</template>
