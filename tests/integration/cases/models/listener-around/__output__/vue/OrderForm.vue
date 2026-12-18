<script setup lang="ts">
import { ref, shallowRef } from "vue";

const plain = ref("");
const trimmed = ref("");
const number = ref<string | number>("");
const notes = ref("");
const lazy = ref("");
const size = ref("a");
const agreed = ref(false);
const log = shallowRef<string[]>([]);

function record(line: string) {
  log.value = [...log.value, line];
}

function onInput() {
  record(`plain ${plain.value}`);
  plain.value = "";
}

function onInput_1() {
  record(`trimmed ${trimmed.value}`);
  trimmed.value = "";
}

function onInput_2() {
  record(`number ${number.value}`);
  number.value = "";
}

function onInput_3() {
  record(`notes ${notes.value}`);
  notes.value = "";
}

function onChange() {
  record(`lazy ${lazy.value}`);
  lazy.value = "";
}

function onChange_1() {
  record(`size ${size.value}`);
  size.value = "a";
}

function onChange_2() {
  record(`agreed ${agreed.value}`);
  agreed.value = false;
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
  <section aria-label="Order">
    <div @input="onInput">
      <input v-model="plain" type="text" aria-label="Plain" />
    </div>
    <div @input="onInput_1">
      <input v-model.trim="trimmed" type="text" aria-label="Trimmed" />
    </div>
    <div @input="onInput_2">
      <input v-model.number="number" type="text" aria-label="Number" />
    </div>
    <div @input="onInput_3">
      <textarea v-model="notes" v-text-caret aria-label="Notes"></textarea>
    </div>
    <div @change="onChange">
      <input v-model.lazy="lazy" type="text" aria-label="Lazy" />
    </div>
    <div @change="onChange_1">
      <select v-model="size" aria-label="Size">
        <option value="a">a</option>
        <option value="b">b</option>
      </select>
    </div>
    <div @change="onChange_2">
      <input v-model="agreed" type="checkbox" aria-label="Agreed" />
    </div>
    <output>[{{ plain }}] [{{ trimmed }}] [{{ number }}] [{{ notes }}] [{{ lazy }}] [{{ size }}] [{{ agreed ? "yes" : "no" }}]</output>
    <ol aria-label="Log">
      <li v-for="(line, index) in log" :key="index">{{ line }}</li>
    </ol>
  </section>
</template>
