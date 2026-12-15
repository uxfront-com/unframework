<script setup lang="ts">
import { ref } from "vue";

const note = ref<string | null>("");
</script>

<template>
  <section aria-label="Sticky note">
    <input v-model="note" type="text" aria-label="Text" />
    <output>{{ note === null ? "No note" : `Note: ${note}` }}</output>
    <button type="button" @click="note = null">Clear</button>
  </section>
</template>
