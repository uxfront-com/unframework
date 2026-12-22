<script setup lang="ts">
import { ref } from "vue";

const low = ref(-50);
const level = ref(-20);
</script>

<template>
  <input v-model.number="level" type="range" aria-label="Min after, root" :min="low" />
</template>
