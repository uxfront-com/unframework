<script setup lang="ts">
import Saver from "./Saver.vue";
import { shallowRef } from "vue";

const log = shallowRef<string[]>([]);

function record(line: string) {
  log.value = [...log.value, line];
}

function onSave(label: string) {
  setTimeout(() => record(`timer ${label}`), 0);
}

function onSave_1(label: string) {
  record(`now ${label}`);
  requestAnimationFrame(() => record(`frame ${label}`));
}

function onClick() {
  setTimeout(() => record("timer click"), 0);
}
</script>

<template>
  <section aria-label="Scheduler">
    <Saver label="Later" @save="onSave" />
    <Saver label="Soon" @save="onSave_1" />
    <Saver label="Native" @click="onClick" />
    <Saver label="Plain" @save="(label) => record(`plain ${label}`)" />
    <ol aria-label="Log">
      <li v-for="(entry, index) in log" :key="index">{{ entry }}</li>
    </ol>
  </section>
</template>
