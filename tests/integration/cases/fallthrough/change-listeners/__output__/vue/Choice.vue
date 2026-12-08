<script setup lang="ts">
const { value } = defineProps<{ value: string }>();
const emit = defineEmits<{ pick: [value: string] }>();
</script>

<template>
  <input
    type="radio"
    name="size"
    :value="value"
    :aria-label="value"
    @change="emit('pick', value)"
  />
</template>
