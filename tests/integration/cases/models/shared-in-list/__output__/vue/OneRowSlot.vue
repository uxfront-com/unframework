<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
defineSlots<{ default?(): unknown }>();

const rows = ["only"];
</script>

<template>
  <div>
    <div v-for="row in rows" :key="row" role="group" :aria-label="`${label} ${row}`">
      <slot />
    </div>
  </div>
</template>
