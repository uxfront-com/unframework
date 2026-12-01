<script setup lang="ts">
const { items } = defineProps<{ items: string[] }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <p class="plain">{{ items.join(", ") }} <slot /></p>
</template>
