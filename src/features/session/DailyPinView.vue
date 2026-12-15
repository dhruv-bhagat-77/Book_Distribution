<script setup lang="ts">
import DailyPinPanel from './DailyPinPanel.vue'
</script>

<template>
  <section class="glass panel narrow-panel">
    <h2>Daily PIN</h2>
    <p class="note">
      The PIN changes by itself every day at 4:00 AM, and every phone then asks for the new one. Share today's PIN with
      members each morning, or tomorrow's PIN the evening before.
    </p>
    <DailyPinPanel />
  </section>
</template>
