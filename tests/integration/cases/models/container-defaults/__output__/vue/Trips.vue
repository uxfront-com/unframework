<script setup lang="ts">
import TripFilter from "./TripFilter.vue";
import { ref, shallowRef } from "vue";

const heading = ref("Trips");
const stops = shallowRef<string[]>(["Porto"]);
const dates = shallowRef<{ from: number; to: number }>({ from: 3, to: 5 });
</script>

<template>
  <section :aria-label="heading">
    <TripFilter :label="`${heading} out`" />
    <TripFilter :label="`${heading} back`" />
    <TripFilter v-model:stops="stops" v-model:dates="dates" label="Bound" />
    <output>Bound to day {{ dates.to }}, {{ stops.join(", ") }}</output>
    <button type="button" @click="heading = 'Journeys'">Rename</button>
  </section>
</template>
