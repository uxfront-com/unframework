<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
</script>

<template>
  <input type="checkbox" class="toggle" :aria-label="label" />
</template>
