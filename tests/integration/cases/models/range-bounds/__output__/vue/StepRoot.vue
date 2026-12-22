<script setup lang="ts">
import { ref } from "vue";

const fine = ref(0.5);
const level = ref(2.5);
</script>

<template>
  <input v-model.number="level" type="range" aria-label="Step after, root" :step="fine" />
</template>
