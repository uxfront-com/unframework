<script setup lang="ts">
const name = defineModel<string>("name", { default: "" });
</script>

<template>
  <input v-model="name" type="text" aria-label="Guest" />
</template>
