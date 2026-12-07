<script setup lang="ts">
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <label class="shell">
    <slot />
  </label>
</template>
