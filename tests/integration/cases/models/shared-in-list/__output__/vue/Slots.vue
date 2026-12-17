<script setup lang="ts">
import MovedSlot from "./MovedSlot.vue";
import OneRowSlot from "./OneRowSlot.vue";
import TwiceSlot from "./TwiceSlot.vue";
import { ref } from "vue";

const both = ref<number | string>(1);
const one = ref<number | string>(1);
const moved = ref<number | string>(1);
</script>

<template>
  <section aria-label="Slots">
    <TwiceSlot label="Twice">
      <input v-model="both" type="number" aria-label="Both" />
    </TwiceSlot>
    <OneRowSlot label="Row">
      <input v-model="one" type="number" aria-label="One" />
    </OneRowSlot>
    <MovedSlot label="Place">
      <input v-model="moved" type="number" aria-label="Moved" />
    </MovedSlot>
    <output>[{{ both }}] [{{ one }}] [{{ moved }}]</output>
  </section>
</template>
