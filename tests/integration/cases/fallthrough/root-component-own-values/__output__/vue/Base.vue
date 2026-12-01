<script setup lang="ts">
import type { Tone } from "./tone";

const { text, tone = "plain" } = defineProps<{ text: string; tone?: Tone }>();
const emit = defineEmits<{ click: [count: number] }>();
const value = defineModel<string>("value", { default: "idle" });

function press() {
  value.value = "pressed";
  emit("click", 42);
}
</script>

<template>
  <button
    type="button"
    class="base own"
    :data-tone="tone"
    @click="press"
  >{{ text }}: {{ value }}</button>
</template>
