<script setup lang="ts">
import OneRowSlot from "./OneRowSlot.vue";
import TwiceSlot from "./TwiceSlot.vue";
import { ref, useTemplateRef } from "vue";

const one = ref<number | string>(1);
const both = ref<number | string>(1);
const story = ref("");
const oneField = useTemplateRef<HTMLInputElement>("oneField");
const bothField = useTemplateRef<HTMLInputElement>("bothField");
const storyField = useTemplateRef<HTMLTextAreaElement>("storyField");
const held = ref("");

function check() {
  held.value = [bothField.value?.tagName, storyField.value?.tagName].join(" ");
}

const vTextCaret = {
  mounted(element: HTMLTextAreaElement) {
    const text = element.value;
    element.value = "";
    element.value = text;
  },
};
</script>

<template>
  <section aria-label="Owned">
    <OneRowSlot label="Row">
      <input ref="oneField" v-model="one" type="number" aria-label="One" />
    </OneRowSlot>
    <TwiceSlot label="Twice">
      <input ref="bothField" v-model="both" type="number" aria-label="Both" />
    </TwiceSlot>
    <TwiceSlot label="Pages">
      <textarea ref="storyField" v-model.trim="story" v-text-caret aria-label="Story"></textarea>
    </TwiceSlot>
    <button type="button" @click="oneField?.focus()">Focus</button>
    <button type="button" @click="check">Check</button>
    <output>[{{ one }}] [{{ both }}] [{{ story }}] {{ held }}</output>
  </section>
</template>
