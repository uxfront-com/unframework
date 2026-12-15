<script setup lang="ts">
import { later } from "./later";
import type { IntrinsicElementAttributes } from "vue";

const { name, link = undefined } = defineProps<
  { name: string; link?: boolean } & /* @vue-ignore */ Omit<
    IntrinsicElementAttributes["a"] & IntrinsicElementAttributes["button"],
    "name" | "link"
  >
>();

const text = await later(name);
</script>

<template>
  <component :is="link ? 'a' : 'button'">{{ text }}</component>
</template>
