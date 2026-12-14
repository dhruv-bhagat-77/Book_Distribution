<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { useUiStore } from '@/stores'
import AppSidebar from './components/AppSidebar.vue'
import AppTopbar from './components/AppTopbar.vue'
import AppToast from '@/components/ui/AppToast.vue'

const ui = useUiStore()
const route = useRoute()

watch(
  () => route.fullPath,
  () => (ui.mobileNavOpen = false),
)
</script>

<template>
  <div class="bg-blobs" aria-hidden="true"><span /><span /><span /></div>
  <div class="shell" :class="{ collapsed: ui.sidebarCollapsed, 'nav-open': ui.mobileNavOpen }">
    <AppSidebar />
    <div class="scrim" @click="ui.mobileNavOpen = false" />
    <div class="main-col">
      <AppTopbar />
      <main class="content">
        <RouterView />
      </main>
    </div>
  </div>
  <AppToast />
</template>
