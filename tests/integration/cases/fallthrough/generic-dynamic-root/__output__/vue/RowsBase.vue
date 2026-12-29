<script setup lang="ts" generic="Row">
import type { IntrinsicElementAttributes } from "vue";

const { rows, ordered = undefined } = defineProps<
  { rows: Row[]; ordered?: boolean } & /* @vue-ignore */ Omit<
    IntrinsicElementAttributes["ol"] & IntrinsicElementAttributes["ul"],
    "rows" | "ordered"
  >
>();
defineSlots<{ row?(props: { row: Row }): unknown }>();
</script>

<template>
  <component :is="ordered ? 'ol' : 'ul'" class="rows-base">
    <li v-for="(row, index) in rows" :key="index">
      <slot name="row" :row="row" />
    </li>
  </component>
</template>
