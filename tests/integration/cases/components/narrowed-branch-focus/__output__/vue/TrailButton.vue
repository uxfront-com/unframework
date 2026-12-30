<script setup lang="ts">
const { page, active } = defineProps<{ page: number; active: "true" | "false" }>();
</script>

<template>
  <button type="button" class="trail-button" :data-active="active">{{ `Page ${page}` }}</button>
</template>
