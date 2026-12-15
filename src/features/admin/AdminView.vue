<script setup lang="ts">
import AdminPanel from './AdminPanel.vue'
</script>

<template>
  <section class="glass panel narrow-panel">
    <h2>Admin</h2>
    <p class="note">
      The PIN changes by itself every day at 4:00 AM. Share today's PIN with members each morning, or tomorrow's the
      evening before. Upload the payment QR that members show customers for GPay sales.
    </p>
    <AdminPanel />
  </section>
</template>
