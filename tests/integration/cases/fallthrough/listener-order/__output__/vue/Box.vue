<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
const emit = defineEmits<{ press: [] }>();
</script>

<template>
  <input type="checkbox" :aria-label="label" @click="emit('press')" />
</template>
