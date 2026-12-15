<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
defineOptions({ inheritAttrs: false });
</script>

<template>
  <div v-bind.attr="Object({ popover: 'auto' })" v-bind="$attrs">{{ label }}</div>
</template>
