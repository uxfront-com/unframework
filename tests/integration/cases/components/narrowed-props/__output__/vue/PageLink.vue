<script setup lang="ts">
const { label, href } = defineProps<{ label: string; href: string }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <a class="page" :href="href">{{ label }}<slot /></a>
</template>
