<script setup lang="ts">
const { show } = defineProps<{ show: boolean }>();
</script>

<template>
  <p v-if="show">Child on</p>
</template>
