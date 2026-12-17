<script setup lang="ts">
import OneRowSlot from "./OneRowSlot.vue";
import TwiceSlot from "./TwiceSlot.vue";
import { ref, useTemplateRef } from "vue";

const one = ref<number | string>(1);
const both = ref<number | string>(1);
const bare = ref<number | string>(1);
const oneField = useTemplateRef<HTMLInputElement>("oneField");
const bothField = useTemplateRef<HTMLInputElement>("bothField");
const held = ref("");
</script>

<template>
  <section aria-label="Faded">
    <OneRowSlot label="Row">
      <Transition name="fade">
        <input ref="oneField" v-model="one" type="number" aria-label="One" />
      </Transition>
    </OneRowSlot>
    <TwiceSlot label="Twice">
      <Transition name="fade">
        <input ref="bothField" v-model="both" type="number" aria-label="Both" />
      </Transition>
    </TwiceSlot>
    <TwiceSlot label="Bare">
      <Transition name="fade">
        <input v-model="bare" type="number" aria-label="Bare" />
      </Transition>
    </TwiceSlot>
    <button type="button" @click="oneField?.focus()">Focus</button>
    <button type="button" @click="held = bothField?.tagName ?? ''">Check</button>
    <output>[{{ one }}] [{{ both }}] [{{ bare }}] {{ held }}</output>
  </section>
</template>
