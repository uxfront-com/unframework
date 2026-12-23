<script setup lang="ts">
import { ref } from "vue";

interface FaderProps {
  start: number;
}

const { start } = defineProps<FaderProps>();

const level = ref(start);
</script>

<template>
  <input v-model.number="level" type="range" />
</template>
