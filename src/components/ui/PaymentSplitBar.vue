<script setup lang="ts">
import { computed } from 'vue'
import { formatPercent } from '@/core/utils/format'

const props = defineProps<{ cash: number; gpay: number }>()
const total = computed(() => props.cash + props.gpay)
const cashPct = computed(() => (total.value ? (props.cash / total.value) * 100 : 0))
const gpayPct = computed(() => (total.value ? 100 - cashPct.value : 0))
</script>

<template>
  <div class="split" role="img" :aria-label="`Cash ${formatPercent(cashPct)}, GPay ${formatPercent(gpayPct)}`">
    <i class="tone-cash" :style="{ width: cashPct + '%' }">{{ cashPct >= 14 ? `Cash ${formatPercent(cashPct)}` : '' }}</i>
    <i class="tone-gpay" :style="{ width: gpayPct + '%' }">{{ gpayPct >= 14 ? `GPay ${formatPercent(gpayPct)}` : '' }}</i>
  </div>
</template>
