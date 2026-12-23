<script setup lang="ts">
import type { IntrinsicElementAttributes } from "vue";

interface ModelChannelProps {
  name: string;
}

const { name } = defineProps<
  ModelChannelProps &
    /* @vue-ignore */ (Omit<
      IntrinsicElementAttributes["input"],
      "name" | "value" | "onUpdate:value" | "autocomplete"
    > &
      Partial<Record<"autocomplete", string>>)
>();
defineOptions({ inheritAttrs: false });
const value = defineModel<number>("value", { default: 0 });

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
  >{{ name }} <input v-model.number="value" type="range" v-bind="restAttrs($attrs)" /></label>
</template>
