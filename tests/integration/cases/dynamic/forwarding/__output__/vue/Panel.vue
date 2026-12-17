<script setup lang="ts">
const slots = defineSlots<{ title?(): unknown; default?(): unknown }>();
</script>

<template>
  <div class="panel">
    <h4>
      <slot name="title">Untitled</slot>
    </h4>
    <div v-if="slots.default" class="body">
      <slot />
    </div>
  </div>
</template>
