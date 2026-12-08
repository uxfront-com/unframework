<script setup lang="ts">
import CheckControl from "./CheckControl.vue";
import { type IntrinsicElementAttributes, computed, useTemplateRef } from "vue";

const { label } = defineProps<
  { label: string } & /* @vue-ignore */ (Omit<
    IntrinsicElementAttributes["input"],
    "label" | "onToggled" | "checked" | "onUpdate:checked" | "autocomplete"
  > &
    Partial<Record<"autocomplete", string>>)
>();
const emit = defineEmits<{ toggled: [] }>();
defineOptions({ inheritAttrs: false });
const checked = defineModel<boolean>("checked", { default: false });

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

const checkControlComponent = useTemplateRef<{ $el: HTMLElementTagNameMap["input"] }>(
  "checkControlComponent",
);

defineExpose({ ufElement: computed(() => checkControlComponent.value?.$el ?? null) });
</script>

<template>
  <label class="check" v-bind="rootAttrs($attrs)">
    <CheckControl
      ref="checkControlComponent"
      v-model:checked="checked"
      title="Check's own"
      @change="() => emit('toggled')"
      v-bind="restAttrs($attrs)"
    />
    <span>{{ label }}</span>
  </label>
</template>
