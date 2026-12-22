<script setup lang="ts">
import { ref } from "vue";

const top = ref(200);
const level = ref(150);
</script>

<template>
  <input v-model.lazy.number="level" type="range" aria-label="Lazy after, root" :max="top" />
</template>
