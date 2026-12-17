<script setup lang="ts">
import { ref, shallowRef } from "vue";

const size = ref<number | string>(1);
const rows = shallowRef(["a", "b"]);
const columns = ["1", "2"];
</script>

<template>
  <section aria-label="Grid">
    <p v-for="row in rows" :key="row">
      <input
        v-for="column in columns"
        :key="column"
        v-model="size"
        type="number"
        :aria-label="`${row}${column}`"
      />
    </p>
    <button type="button" @click="rows = [...rows].reverse()">Reverse</button>
    <button type="button" @click="rows = ['b']">Drop</button>
    <button type="button" @click="rows = ['a', 'b']">Restore</button>
    <output>[{{ size }}]</output>
  </section>
</template>
