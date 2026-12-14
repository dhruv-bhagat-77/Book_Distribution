<script setup lang="ts">
import AppIcon from './AppIcon.vue'

const model = defineModel<string>({ default: '' })
withDefaults(defineProps<{ placeholder?: string }>(), { placeholder: 'Search' })
</script>

<template>
  <label class="search">
    <AppIcon name="search" :size="18" />
    <input v-model="model" type="search" :placeholder="placeholder" :aria-label="placeholder" />
  </label>
</template>
