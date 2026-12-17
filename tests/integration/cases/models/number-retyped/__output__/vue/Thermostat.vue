<script setup lang="ts">
import Offset from "./Offset.vue";
import { ref } from "vue";

const temp = ref<number | string>(1);
const step = ref<number | string>(1);
const limit = ref<number | string>(1);
const offset = ref<number | string>(1);
const edits = ref(0);

function onInput() {
  edits.value = edits.value + 1;
}

function onInput_1() {
  edits.value = edits.value + 1;
}

function onClick() {
  temp.value = 10;
}
</script>

<template>
  <section aria-label="Thermostat">
    <label>Temperature<input v-model="temp" type="number" /></label>
    <label>Step<input v-model="step" type="number" @input="onInput" /></label>
    <label>Limit<input v-model.lazy="limit" type="number" @input="onInput_1" /></label>
    <Offset v-model:offset="offset" />
    <output>[{{ temp }}] [{{ step }}] [{{ limit }}] [{{ offset }}] {{ typeof temp }}</output>
    <p>Edits: {{ edits }}</p>
    <button type="button" @click="onClick">Ten</button>
  </section>
</template>
