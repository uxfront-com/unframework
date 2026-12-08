<script setup lang="ts">
import Box from "./Box.vue";
import { ref, shallowRef } from "vue";

const agreed = ref(false);
const log = shallowRef<string[]>([]);

function record(line: string) {
  log.value = [...log.value, line];
}
</script>

<template>
  <section aria-label="Order">
    <form aria-label="Choices" @change="record('form change')">
      <input v-model="agreed" type="checkbox" aria-label="A" @change="record(`a own ${agreed}`)" />
      <input
        type="checkbox"
        aria-label="B"
        @change="record('b one')"
        @change.once="record('b once')"
      />
      <Box label="C" @press="() => record('c own')" @click="(event) => event.preventDefault()" />
    </form>
    <ol aria-label="Log">
      <li v-for="(entry, index) in log" :key="index">{{ entry }}</li>
    </ol>
  </section>
</template>
