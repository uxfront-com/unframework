<script setup lang="ts">
import { later } from "./later";

const { hint } = defineProps<{ hint: string }>();

const text = await later(hint);
</script>

<template>
  <input type="button" :value="text" />
</template>
