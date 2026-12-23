<script setup lang="ts">
import { ref } from "vue";

interface LazyFaderProps {
  start: number;
}

const { start } = defineProps<LazyFaderProps>();

const level = ref(start);
</script>

<template>
  <input v-model.lazy.number="level" type="range" />
</template>
