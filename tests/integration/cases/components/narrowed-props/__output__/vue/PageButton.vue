<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
const emit = defineEmits<{ pick: [] }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <button type="button" class="page" @click="emit('pick')">{{ label }}<slot /></button>
</template>
