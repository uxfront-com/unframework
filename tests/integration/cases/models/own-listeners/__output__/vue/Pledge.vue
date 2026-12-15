<script setup lang="ts">
import { ref } from "vue";

const emit = defineEmits<{ heard: [line: string] }>();

const pledged = ref(false);
</script>

<template>
  <input
    v-model="pledged"
    type="checkbox"
    aria-label="Pledge"
    @change="emit('heard', `own ${pledged}`)"
  />
</template>
