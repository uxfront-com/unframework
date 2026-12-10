<script setup lang="ts">
import Memo from "./Memo.vue";

const { label } = defineProps<{ label: string }>();
const slots = defineSlots<{ default?(): unknown }>();
</script>

<template>
  <Memo :label="label">
    <template v-if="slots.default" #default>
      <slot />
    </template>
  </Memo>
</template>
