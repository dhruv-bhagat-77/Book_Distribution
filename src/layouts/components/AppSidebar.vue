<script setup lang="ts">
import { NAVIGATION } from '@/app/navigation'
import { APP_NAME } from '@/core/constants'
import { computed, ref } from 'vue'
import { useInventoryStore, useSessionStore, useUiStore } from '@/stores'
import { useInstallPrompt } from '@/composables/useInstallPrompt'
import AppIcon from '@/components/ui/AppIcon.vue'

const ui = useUiStore()
const inventory = useInventoryStore()
const session = useSessionStore()
const installer = useInstallPrompt()
const iosHintOpen = ref(false)

async function onInstall(): Promise<void> {
  if (installer.canPrompt.value) {
    if (await installer.install()) ui.notify('App installed. Open it from your home screen.')
  } else iosHintOpen.value = !iosHintOpen.value
}

const syncLabel = computed(() => {
  if (!session.online) return 'Offline: changes are not saved'
  if (!session.lastSync) return 'Connecting…'
  const time = new Date(session.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return `Synced ${time}`
})
</script>

<template>
  <aside class="sidebar glass" aria-label="Main navigation">
    <div class="brand">
      <span class="logo"><AppIcon name="book" :size="22" /></span>
      <div class="brand-text">
        <b>{{ APP_NAME }}</b>
        <small>Stock & sales</small>
      </div>
      <button type="button" class="icon-btn close-mobile" aria-label="Close menu" @click="ui.mobileNavOpen = false">
        <AppIcon name="x" />
      </button>
    </div>

    <nav class="nav">
      <div v-for="group in NAVIGATION" :key="group.title" class="nav-group">
        <p class="nav-title">{{ group.title }}</p>
        <RouterLink
          v-for="item in group.items"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          exact-active-class="active"
          :title="ui.sidebarCollapsed ? item.label : undefined"
        >
          <AppIcon :name="item.icon" />
          <span class="nav-label">{{ item.label }}</span>
          <em v-if="item.to === '/reports/stock' && inventory.lowStock.length" class="nav-badge">
            {{ inventory.lowStock.length }}
          </em>
        </RouterLink>
      </div>
    </nav>

    <div class="sidebar-foot">
      <button
        v-if="installer.canPrompt.value || installer.showIosHint.value"
        type="button"
        class="nav-link install-btn"
        title="Install this app on your phone or computer"
        @click="onInstall"
      >
        <AppIcon name="plus" />
        <span class="nav-label">Install app</span>
      </button>
      <p v-if="iosHintOpen" class="install-hint nav-label">
        On iPhone: tap <b>Share</b> (the square with an arrow) in Safari, then <b>Add to Home Screen</b>.
      </p>
      <button
        type="button"
        class="nav-link collapse-btn"
        :aria-label="ui.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        @click="ui.sidebarCollapsed = !ui.sidebarCollapsed"
      >
        <AppIcon name="chevronLeft" class="chev" />
        <span class="nav-label">Collapse</span>
      </button>
      <button
        type="button"
        class="nav-link"
        title="End access on this device now; today's PIN is needed to open it again"
        @click="session.lock()"
      >
        <AppIcon name="x" />
        <span class="nav-label">Lock this device</span>
      </button>
      <p class="storage-note nav-label" :class="{ offline: !session.online }" role="status">
        <span class="dot" aria-hidden="true" />{{ syncLabel }}
      </p>
    </div>
  </aside>
</template>
