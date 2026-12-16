<script setup lang="ts">
const value = defineModel<string>("value", { default: "" });
</script>

<template>
  <input v-model.lazy="value" type="text" />
</template>
