<script setup lang="ts">
import { ref, shallowRef } from "vue";

const bounds = shallowRef<{ max: number }>({ max: 200 });
const level = ref(150);
</script>

<template>
  <input v-model.number="level" type="range" aria-label="Spread after, root" :max="bounds.max" />
</template>
