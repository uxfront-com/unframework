<script setup lang="ts">
import Check from "./Check.vue";
import Choice from "./Choice.vue";
import Toggle from "./Toggle.vue";
import { shallowRef } from "vue";

const channels = ["email", "sms"];
const sizes = ["S", "M"];
const log = shallowRef<string[]>([]);

function record(line: string) {
  log.value = [...log.value, line];
}

function input(name: string, event: Event) {
  record(`${name}: input on ${(event.currentTarget as Element).localName}`);
}

function change(name: string, event: Event) {
  const target = event.currentTarget as HTMLInputElement;
  record(`${name}: change on ${target.localName} checked=${target.checked}`);
}
</script>

<template>
  <section aria-label="Settings">
    <form aria-label="Notifications" @change="record('form change')">
      <Toggle
        v-for="channel in channels"
        :key="channel"
        :label="channel"
        @input="(event) => input(channel, event)"
        @change="(event) => change(channel, event)"
      />
      <Toggle
        label="Muted"
        @click="(event) => event.preventDefault()"
        @change="(event) => change('muted', event)"
      />
      <Check
        label="Agree"
        @input="(event) => input('agree', event)"
        @change="(event) => change('agree', event)"
      />
      <div role="radiogroup" aria-label="Size">
        <Choice
          v-for="size in sizes"
          :key="size"
          :value="size"
          @pick="(value) => record(`pick ${value}`)"
          @change="(event) => change('size', event)"
        />
      </div>
    </form>
    <ol aria-label="Log">
      <li v-for="(entry, index) in log" :key="index">{{ entry }}</li>
    </ol>
  </section>
</template>
