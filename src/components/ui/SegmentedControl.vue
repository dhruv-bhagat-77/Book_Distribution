<script setup lang="ts" generic="T extends string">
const model = defineModel<T>({ required: true })
defineProps<{ options: readonly T[]; name: string; label?: string; size?: 'sm' | 'md' }>()
</script>

<template>
  <div class="seg" :class="{ 'seg-sm': size === 'sm' }" role="radiogroup" :aria-label="label">
    <label v-for="o in options" :key="o" class="seg-opt" :class="[`tone-${o.toLowerCase()}`, { on: model === o }]">
      <input v-model="model" type="radio" :name="name" :value="o" />{{ o }}
    </label>
  </div>
</template>
