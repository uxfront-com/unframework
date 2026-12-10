<script setup lang="ts">
defineSlots<{ title?(): unknown; default?(): unknown }>();
</script>

<template>
  <div class="card">
    <h3>
      <slot name="title">Untitled</slot>
    </h3>
    <slot>No body</slot>
  </div>
</template>
