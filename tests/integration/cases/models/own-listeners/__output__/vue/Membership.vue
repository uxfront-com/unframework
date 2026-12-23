<script setup lang="ts">
import Filters from "./Filters.vue";
import Pledge from "./Pledge.vue";
import Reminder from "./Reminder.vue";
import { ref, shallowRef } from "vue";

const agree = ref(false);
const plan = ref("monthly");
const size = ref("s");
const name = ref("");
const notes = ref("");
const seats = ref<number | string>(1);
const code = ref("");
const alerts = ref(false);
const log = shallowRef<string[]>([]);

function record(line: string) {
  log.value = [...log.value, line];
}

function named(event: Event) {
  const field = event.currentTarget as HTMLInputElement;
  record(`name ${name.value} ${field.value}`);
}

function onInput() {
  if (notes.value === "") return;
  record(`notes ${notes.value}`);
}

async function onChange() {
  record(`alerts ${alerts.value}`);
  await Promise.resolve();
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
  <section aria-label="Membership">
    <label><input v-model="agree" type="checkbox" @change="record(`agree ${agree}`)" />Agree</label>
    <label><input v-model="plan" type="radio" name="plan" value="monthly" />Monthly</label>
    <label><input
      v-model="plan"
      type="radio"
      name="plan"
      value="yearly"
      @change="record(`plan ${plan}`)"
    />Yearly</label>
    <label>Size<select
      v-model="size"
      @change="record(`size ${size}`)"
    ><option value="s">Small</option><option value="l">Large</option></select></label>
    <label>Name<input v-model="name" type="text" @input="named" /></label>
    <label>Notes<textarea v-model="notes" v-text-caret @input="onInput"></textarea></label>
    <label>Seats<input
      v-model.number="seats"
      type="text"
      @input="record(`seats ${typeof seats} ${seats}`)"
    /></label>
    <label>Code<input v-model.trim="code" type="text" @input="record(`code [${code}]`)" /></label>
    <label><input v-model="alerts" type="checkbox" @change="onChange" />Alerts</label>
    <Pledge @heard="record" @change="() => record('consumer')" />
    <Reminder @heard="record" @change="() => record('reminded')" />
    <Filters @heard="record" />
    <output>{{ String(agree) }}, {{ plan }}, {{ size }}, {{ name }}, {{ notes }}, {{ seats }}, {{ code }}, {{ String(alerts) }}</output>
    <ol aria-label="Log">
      <li v-for="(line, index) in log" :key="index">{{ line }}</li>
    </ol>
  </section>
</template>
