<script setup lang="ts">
const offset = defineModel<number | string>("offset", { default: 0 });
</script>

<template>
  <input v-model="offset" type="number" aria-label="Offset" />
</template>
