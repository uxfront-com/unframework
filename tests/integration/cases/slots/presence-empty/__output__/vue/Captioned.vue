<script setup lang="ts">
import Memo from "./Memo.vue";

const { label } = defineProps<{ label: string }>();
defineSlots<{ caption?(): unknown }>();
</script>

<template>
  <Memo :label="label">
    <slot name="caption" />
  </Memo>
</template>
