<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
const stops = defineModel<string[]>("stops", { default: () => [] });
const dates = defineModel<{ from: number; to: number }>("dates", {
  default: () => ({ from: 1, to: 7 }),
});

function extend() {
  stops.value = [...stops.value, `Stop ${stops.value.length + 1}`];
  dates.value = { from: dates.value.from, to: dates.value.to + 1 };
}
</script>

<template>
  <fieldset>
    <legend>{{ label }}</legend>
    <p>{{ label }}: days {{ dates.from }} to {{ dates.to }}, {{ stops.join(", ") || "direct" }}</p>
    <button type="button" @click="extend">Extend {{ label }}</button>
  </fieldset>
</template>
