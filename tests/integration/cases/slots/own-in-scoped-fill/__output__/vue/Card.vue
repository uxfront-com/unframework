<script setup lang="ts">
import Caption from "./Caption.vue";

const { label } = defineProps<{ label: string }>();
defineSlots<{ default?(): unknown; hint?(): unknown }>();
</script>

<template>
  <Caption :text="label">
    <template #default="{ text }">
      <b>
        <slot>{{ text }}</slot>
      </b>
    </template>
    <template #hint="{ text }">
      <i>
        <slot name="hint">{{ text.toLowerCase() }}</slot>
      </i>
    </template>
  </Caption>
</template>
