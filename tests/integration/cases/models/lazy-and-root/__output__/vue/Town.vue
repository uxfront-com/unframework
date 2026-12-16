<script setup lang="ts">
const emit = defineEmits<{ heard: [line: string] }>();
const town = defineModel<string>("town", { default: "" });
</script>

<template>
  <label>Town<input v-model.lazy="town" type="text" @change="emit('heard', `town ${town}`)" /></label>
</template>
