<script setup lang="ts">
import Handle from "./Handle.vue";
import Nickname from "./Nickname.vue";
import Town from "./Town.vue";
import { ref, shallowRef } from "vue";

const city = ref("");
const code = ref("");
const about = ref("");
const seats = ref<number | string>(1);
const town = ref("");
const handle = ref("");
const log = shallowRef<string[]>([]);

function record(line: string) {
  log.value = [...log.value, line];
}

function onChange() {
  code.value = code.value.toUpperCase();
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
  <section aria-label="Trip">
    <label>City<input v-model.lazy="city" type="text" @change="record(`city ${city}`)" /></label>
    <label>Code<input v-model.lazy="code" type="text" @change="onChange" /></label>
    <label>About<textarea
      v-model.lazy="about"
      v-text-caret
      @change.once="record(`first about ${about}`)"
      @change="record(`about ${about}`)"
    ></textarea></label>
    <label>Seats<input
      v-model.lazy="seats"
      type="number"
      @change="record(`seats ${Number(seats) + 1}`)"
    /></label>
    <Town v-model:town="town" @heard="record" />
    <Nickname @heard="record" @input="() => record('consumer')" />
    <Handle v-model:handle="handle" @input="() => record(`handle ${handle}`)" />
    <output>{{ city }}, {{ code }}, {{ about }}, {{ seats }}, {{ town }}, {{ handle }}</output>
    <ol aria-label="Log">
      <li v-for="(line, index) in log" :key="index">{{ line }}</li>
    </ol>
  </section>
</template>
