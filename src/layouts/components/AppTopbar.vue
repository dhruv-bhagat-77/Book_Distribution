<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useSalesStore, useUiStore } from '@/stores'
import { formatMoney } from '@/core/utils/format'
import AppIcon from '@/components/ui/AppIcon.vue'

const route = useRoute()
const ui = useUiStore()
const sales = useSalesStore()
</script>

<template>
  <header class="topbar glass">
    <button type="button" class="icon-btn menu-btn" aria-label="Open menu" @click="ui.mobileNavOpen = true">
      <AppIcon name="menu" />
    </button>
    <h1>{{ route.meta.title }}</h1>
    <div class="topbar-right">
      <div class="today">
        <small>Today's sales</small>
        <b>{{ formatMoney(sales.todayTotal) }}</b>
      </div>
      <RouterLink v-if="route.name !== 'sales'" to="/sales" class="btn primary">
        <AppIcon name="plus" :size="18" />New sale
      </RouterLink>
    </div>
  </header>
</template>
