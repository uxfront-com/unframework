<script setup lang="ts">
import { ref } from "vue";

const many = ref<number | string>(1);
const rows = ["a", "b"];
</script>

<template>
  <section aria-label="Rows">
    <input
      v-for="row in rows"
      :key="row"
      v-model="many"
      type="number"
      :aria-label="`Many ${row}`"
    />
  </section>
</template>
