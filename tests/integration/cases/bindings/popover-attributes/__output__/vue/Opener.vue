<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
</script>

<template>
  <button type="button">{{ label }}</button>
</template>
