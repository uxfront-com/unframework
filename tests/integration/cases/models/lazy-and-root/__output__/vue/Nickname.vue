<script setup lang="ts">
import { ref } from "vue";

const emit = defineEmits<{ heard: [line: string] }>();

const nickname = ref("");
</script>

<template>
  <input
    v-model="nickname"
    type="text"
    aria-label="Nickname"
    @input="emit('heard', `own ${nickname}`)"
  />
</template>
