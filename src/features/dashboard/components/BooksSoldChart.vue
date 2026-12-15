<script setup lang="ts">
import { computed, ref } from 'vue'
import type { StockLine } from '@/core/types'
import { formatNumber } from '@/core/utils/format'

/** Pieces sold per book, Regular and Sponsored stacked; books with no sales are left out. */
const props = defineProps<{ lines: StockLine[] }>()

const rows = computed(() => props.lines.filter((l) => l.sold > 0).sort((a, b) => b.sold - a.sold))
const max = computed(() => Math.max(1, ...rows.value.map((l) => l.sold)))
const pct = (v: number): string => `${(v / max.value) * 100}%`
const hover = ref<string | null>(null)
</script>

<template>
  <div class="chart">
    <div class="chart-head">
      <div class="chart-legend" aria-hidden="true">
        <span><i class="swatch s-regular" />Regular</span>
        <span><i class="swatch s-sponsored" />Sponsored</span>
      </div>
      <span class="note">Pieces sold · all time</span>
    </div>

    <p v-if="!rows.length" class="note">No books sold yet.</p>
    <div v-else class="hbars" @mouseleave="hover = null">
      <div
        v-for="l in rows"
        :key="l.item.id"
        class="hbar-row"
        tabindex="0"
        :aria-label="`${l.item.name}: ${l.sold} sold, ${l.regular.sold} regular, ${l.sponsored.sold} sponsored`"
        @mouseenter="hover = l.item.id"
        @focus="hover = l.item.id"
        @blur="hover = null"
      >
        <span class="hbar-name">{{ l.item.name }}</span>
        <div class="hbar-track">
          <div class="hbar" :style="{ width: pct(l.sold) }">
            <i v-if="l.regular.sold" class="cseg s-regular" :style="{ flexGrow: l.regular.sold }" />
            <i v-if="l.sponsored.sold" class="cseg s-sponsored" :style="{ flexGrow: l.sponsored.sold }" />
          </div>
          <span class="hbar-value">{{ formatNumber(l.sold) }}</span>
        </div>
        <div v-if="hover === l.item.id" class="chart-tip" role="status">
          <b>{{ l.item.name }}</b>
          <span><i class="swatch s-regular" />Regular {{ formatNumber(l.regular.sold) }}</span>
          <span><i class="swatch s-sponsored" />Sponsored {{ formatNumber(l.sponsored.sold) }}</span>
          <span class="tip-total">{{ formatNumber(l.stock) }} left in stock</span>
        </div>
      </div>
    </div>
  </div>
</template>
