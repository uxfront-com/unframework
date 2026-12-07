<script setup lang="ts">
import ControlBase from "./ControlBase.vue";
import ShellBase from "./ShellBase.vue";
import { type IntrinsicElementAttributes, computed, useTemplateRef } from "vue";

const { size } = defineProps<
  { size: "sm" | "lg" } & /* @vue-ignore */ (Omit<
    IntrinsicElementAttributes["input"],
    "size" | "autocomplete"
  > &
    Partial<Record<"autocomplete", string>>)
>();
defineOptions({ inheritAttrs: false });

/** The consumer's class and style, and the scope attributes of the styled parents, for the root. */
function rootAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attrs).filter(
      ([name]) => name === "class" || name === "style" || name.startsWith("data-uf-"),
    ),
  );
}

/** What the consumer passes, but what the root keeps. */
function restAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attrs).filter(
      ([name]) => !(name === "class" || name === "style" || name.startsWith("data-uf-")),
    ),
  );
}

const controlBaseComponent = useTemplateRef<{ $el: HTMLElementTagNameMap["input"] }>(
  "controlBaseComponent",
);

defineExpose({ ufElement: computed(() => controlBaseComponent.value?.$el ?? null) });
</script>

<template>
  <ShellBase :class="`minimal minimal-${size}`" v-bind="rootAttrs($attrs)">
    <ControlBase ref="controlBaseComponent" v-bind="restAttrs($attrs)" />
  </ShellBase>
</template>
