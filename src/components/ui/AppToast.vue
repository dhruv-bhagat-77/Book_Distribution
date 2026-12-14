<script setup lang="ts">
import { useUiStore } from '@/stores'

const ui = useUiStore()
</script>

<template>
  <Transition name="toast">
    <div v-if="ui.toast" :key="ui.toast.id" class="toast glass" :class="`toast-${ui.toast.tone}`" role="status">
      {{ ui.toast.message }}
    </div>
  </Transition>
</template>
