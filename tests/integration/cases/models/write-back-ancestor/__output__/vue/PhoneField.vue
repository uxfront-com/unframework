<script setup lang="ts">
const number = defineModel<string>("number", { default: "" });
</script>

<template>
  <input v-model="number" type="text" aria-label="Phone" />
</template>
