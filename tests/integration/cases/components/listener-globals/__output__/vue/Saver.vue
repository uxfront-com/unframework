<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
const emit = defineEmits<{ save: [label: string] }>();
</script>

<template>
  <button type="button" @click="emit('save', label)">{{ label }}</button>
</template>
