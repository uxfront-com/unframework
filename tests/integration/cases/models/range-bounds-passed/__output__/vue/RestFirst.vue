<script setup lang="ts">
import { type IntrinsicElementAttributes, ref } from "vue";

interface RestFirstProps {
  name: string;
  start: number;
}

const { name, start } = defineProps<
  RestFirstProps &
    /* @vue-ignore */ (Omit<
      IntrinsicElementAttributes["input"],
      "name" | "start" | "autocomplete"
    > &
      Partial<Record<"autocomplete", string>>)
>();
defineOptions({ inheritAttrs: false });

const level = ref(start);

/** The scope attributes of the styled parents that render this component, for its root. */
function scopeAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(attrs).filter(([name]) => name.startsWith("data-uf-")));
}

/** What the consumer passes, but the scope attributes its root keeps. */
function restAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(attrs).filter(([name]) => !name.startsWith("data-uf-")));
}
</script>

<template>
  <label
    v-bind="scopeAttrs($attrs)"
  >{{ name }} <input v-model.number="level" type="range" v-bind="restAttrs($attrs)" /></label>
</template>
