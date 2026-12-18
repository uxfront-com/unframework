<script setup lang="ts">
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <button type="button" data-part="leaf">
    <slot>Empty</slot>
  </button>
</template>
