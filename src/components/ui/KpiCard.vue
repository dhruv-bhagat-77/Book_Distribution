<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

defineProps<{ label: string; value: string; tone?: 'cash' | 'gpay' | 'alert' | 'accent'; icon?: IconName }>()
</script>

<template>
  <div class="glass kpi" :class="tone && `kpi-${tone}`">
    <span v-if="icon" class="kpi-icon"><AppIcon :name="icon" :size="18" /></span>
    <b>{{ value }}</b>
    <span class="kpi-label">{{ label }}</span>
  </div>
</template>
