<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
defineSlots<{ empty?(): unknown }>();
</script>

<template>
  <section class="listing" :aria-label="label">
    <slot name="empty" />
  </section>
</template>
