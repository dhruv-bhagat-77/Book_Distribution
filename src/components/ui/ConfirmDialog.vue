<script setup lang="ts">
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{ open: boolean; message: string; confirmLabel?: string }>(), {
  confirmLabel: 'Delete',
})
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)

watch(
  () => props.open,
  (open) => {
    const d = dialog.value
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  },
)
</script>

<template>
  <dialog ref="dialog" class="glass dialog" @cancel.prevent="emit('cancel')">
    <p>{{ message }}</p>
    <div class="btns">
      <button type="button" class="btn danger" @click="emit('confirm')">{{ confirmLabel }}</button>
      <button type="button" class="btn ghost" @click="emit('cancel')">Keep</button>
    </div>
  </dialog>
</template>
