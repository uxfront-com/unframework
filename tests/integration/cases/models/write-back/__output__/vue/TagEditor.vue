<script setup lang="ts">
import { ref } from "vue";

const alias = ref("");
const seats = ref<number | string>("");
const label = ref("");
const code = ref("");
const limit = ref<number | string>(1);
const owner = ref("");
const edits = ref(0);

function onInput() {
  alias.value = "";
}

function onInput_1() {
  if (Number(seats.value) > 10) seats.value = 10;
}

function onInput_2() {
  edits.value = edits.value + 1;
}

function onChange() {
  label.value = "";
}

function onChange_1() {
  code.value = code.value.toUpperCase();
}

function onChange_2() {
  limit.value = Math.min(Number(limit.value), 10);
}

function onBlur() {
  owner.value = "";
}
</script>

<template>
  <section aria-label="Tag editor">
    <div>
      <label>Alias<input v-model.trim="alias" type="text" @input="onInput" /></label>
    </div>
    <div>
      <label>Seats<input v-model="seats" type="number" @input="onInput_1" /></label>
    </div>
    <div>
      <label>Label<input v-model.lazy="label" type="text" @input="onInput_2" @change="onChange" /></label>
    </div>
    <div>
      <label>Code<input v-model.lazy="code" type="text" @change="onChange_1" /></label>
    </div>
    <div>
      <label>Limit<input v-model.lazy="limit" type="number" @change="onChange_2" /></label>
    </div>
    <div>
      <label>Owner<input v-model.lazy="owner" type="text" @blur="onBlur" /></label>
    </div>
    <output>[{{ alias }}] [{{ seats }}] [{{ label }}] [{{ code }}] [{{ limit }}] [{{ owner }}]</output>
    <p>Edits: {{ edits }}</p>
  </section>
</template>
