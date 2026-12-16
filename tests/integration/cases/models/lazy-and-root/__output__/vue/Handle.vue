<script setup lang="ts">
const handle = defineModel<string>("handle", { default: "" });
</script>

<template>
  <input v-model.trim="handle" type="text" aria-label="Handle" />
</template>
