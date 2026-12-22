<script setup lang="ts">
import LazyRoot from "./LazyRoot.vue";
import MaxRoot from "./MaxRoot.vue";
import MinRoot from "./MinRoot.vue";
import SpreadRoot from "./SpreadRoot.vue";
import StepRoot from "./StepRoot.vue";
import { ref, shallowRef } from "vue";

const top = ref(200);
const low = ref(-50);
const fine = ref(0.5);
const bounds = shallowRef<{ max: number }>({ max: 200 });
const level = ref(150);
const cold = ref(-20);
const half = ref(2.5);
</script>

<template>
  <form aria-label="Mixer">
    <input v-model.number="level" type="range" aria-label="Max after" :max="top" />
    <input v-model.number="level" type="range" aria-label="Max before" :max="top" />
    <input v-model.lazy.number="level" type="range" aria-label="Lazy after" :max="top" />
    <input v-model.lazy.number="level" type="range" aria-label="Lazy before" :max="top" />
    <input v-model.number="cold" type="range" aria-label="Min after" :min="low" />
    <input v-model.number="cold" type="range" aria-label="Min before" :min="low" />
    <input v-model.number="half" type="range" aria-label="Step after" :step="fine" />
    <input v-model.number="half" type="range" aria-label="Step before" :step="fine" />
    <input v-model.number="level" type="range" aria-label="Spread after" :max="bounds.max" />
    <MaxRoot />
    <LazyRoot />
    <MinRoot />
    <StepRoot />
    <SpreadRoot />
    <output>{{ level }} {{ cold }} {{ half }}</output>
  </form>
</template>
