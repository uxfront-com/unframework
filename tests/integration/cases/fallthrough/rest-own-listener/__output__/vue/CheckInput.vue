<script setup lang="ts">
const checked = defineModel<boolean>("checked", { default: false });
</script>

<template>
  <input v-model="checked" type="checkbox" />
</template>
