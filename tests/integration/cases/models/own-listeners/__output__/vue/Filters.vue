<script setup lang="ts">
import { ref } from "vue";

const emit = defineEmits<{ heard: [line: string] }>();

const muted = ref(false);
const query = ref("");
const alias = ref("");
</script>

<template>
  <fieldset>
    <legend>Filters</legend>
    <label><input
      v-model="muted"
      type="checkbox"
      @change="emit('heard', `muted ${muted}`)"
      @change.once="emit('heard', `first muted ${muted}`)"
    />Muted</label>
    <label>Query<input
      v-model="query"
      type="text"
      @input.once="emit('heard', `first query ${query}`)"
      @input="emit('heard', `query ${query}`)"
    /></label>
    <label>Alias<input
      v-model.trim="alias"
      type="text"
      @input.once="emit('heard', `first alias ${alias}`)"
    /></label>
    <p>{{ String(muted) }}, {{ query }}, {{ alias }}</p>
  </fieldset>
</template>
