<script setup lang="ts">
const emit = defineEmits<{ edited: [] }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <div @input="emit('edited')">
    <slot />
  </div>
</template>
