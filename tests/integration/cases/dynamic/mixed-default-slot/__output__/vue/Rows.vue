<script setup lang="ts">
const { items } = defineProps<{ items: string[] }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <ul class="rows" aria-label="Rows">
    <li v-for="item in items" :key="item">{{ item }} <slot /></li>
  </ul>
</template>
