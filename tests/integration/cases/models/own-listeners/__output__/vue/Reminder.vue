<script setup lang="ts">
import { ref } from "vue";

const emit = defineEmits<{ heard: [line: string] }>();

const reminded = ref(false);

async function onChange() {
  emit("heard", `remind ${reminded.value}`);
  await Promise.resolve();
}
</script>

<template>
  <input v-model="reminded" type="checkbox" aria-label="Remind me" @change="onChange" />
</template>
