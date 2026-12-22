<script setup lang="ts">
const value = defineModel<number>("value", { default: 0 });
</script>

<template>
  <input v-model.number="value" type="range" />
</template>
