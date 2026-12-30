<script setup lang="ts">
import Results from "./Results.vue";

const { filled, searching } = defineProps<{ filled: boolean; searching: boolean }>();
</script>

<template>
  <main>
    <Results v-if="filled" :searching="searching" empty-label="No rows">
      <template #empty>Add a row</template>
    </Results>
    <Results v-else :searching="searching" empty-label="No rows" />
  </main>
</template>
