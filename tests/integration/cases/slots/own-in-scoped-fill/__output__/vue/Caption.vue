<script setup lang="ts">
const { text } = defineProps<{ text: string }>();
defineSlots<{
  default?(props: { text: string }): unknown;
  hint?(props: { text: string }): unknown;
}>();
</script>

<template>
  <p class="caption">
    <span class="caption-text"><slot :text="text" /></span> <small><slot name="hint" :text="text" /></small>
  </p>
</template>
