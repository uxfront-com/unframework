<script setup lang="ts">
import Box from "./Box.vue";
import Check from "./Check.vue";
import { shallowRef } from "vue";

const log = shallowRef<string[]>([]);

function record(line: string) {
  log.value = [...log.value, line];
}

function change(name: string, event: Event) {
  const target = event.currentTarget as HTMLInputElement;
  record(`${name}: change on ${target.localName} checked=${target.checked}`);
}
</script>

<template>
  <section aria-label="Form">
    <Check
      label="Agree"
      title="Agree to the terms"
      @toggled="() => record('agree: toggled')"
      @change="(event) => change('agree', event)"
    />
    <Box
      label="Subscribe"
      title="Subscribe to the newsletter"
      @toggled="() => record('subscribe: toggled')"
      @change="(event) => change('subscribe', event)"
    />
    <ol aria-label="Log">
      <li v-for="(entry, index) in log" :key="index">{{ entry }}</li>
    </ol>
  </section>
</template>
