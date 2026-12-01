<script setup lang="ts">
import Accent from "./Accent.vue";
import Wrap from "./Wrap.vue";
import type { Tone } from "./tone";
import { ref, shallowRef } from "vue";

const override = shallowRef<Tone | undefined>(undefined);
const log = ref("");
</script>

<template>
  <section aria-label="Panel">
    <Accent
      text="Four"
      :tone="override"
      @pressed="() => (log = log + 'pressed ')"
      @click="(count) => (log = log + String(count))"
    />
    <Accent text="Five" />
    <Wrap text="Six" />
    <Wrap
      text="Seven"
      :tone="override"
      @pressed="() => (log = log + 'pressed ')"
      @click="(count) => (log = log + String(count))"
    />
    <button type="button" @click="override = 'soft'">Soften</button>
    <p>Log: {{ log }}</p>
  </section>
</template>
