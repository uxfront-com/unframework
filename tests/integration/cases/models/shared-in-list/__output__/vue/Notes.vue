<script setup lang="ts">
import { ref } from "vue";

const title = ref("");
const place = ref("Rome");
const count = ref<number | string>(1);
const story = ref("");
const rows = ["a", "b"];

const vTextCaret = {
  mounted(element: HTMLTextAreaElement) {
    const text = element.value;
    element.value = "";
    element.value = text;
  },
};
</script>

<template>
  <section aria-label="Notes">
    <p v-for="row in rows" :key="row">
      <input v-model.trim="title" :aria-label="`Title ${row}`" />
      <input v-model.lazy="place" :aria-label="`Place ${row}`" />
      <input v-model.number="count" :aria-label="`Count ${row}`" />
      <textarea v-model.trim="story" v-text-caret :aria-label="`Story ${row}`"></textarea>
    </p>
    <output>[{{ title }}] [{{ place }}] [{{ count }}] [{{ story }}]</output>
  </section>
</template>
