<script setup lang="ts">
export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url";

const { label, type } = defineProps<{ label: string; type: FieldType }>();
const value = defineModel<string>("value", { default: "" });
</script>

<template>
  <label>{{ label }} <input v-model="value" :type="type" /></label>
</template>
