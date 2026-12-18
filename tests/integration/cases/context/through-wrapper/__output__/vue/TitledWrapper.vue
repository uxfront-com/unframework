<script setup lang="ts">
import NameProvider from "./NameProvider.vue";

const { name } = defineProps<{ name: string }>();
const slots = defineSlots<{ title?(): unknown }>();
</script>

<template>
  <NameProvider :name="name">
    <template v-if="slots.title" #title>
      <slot name="title" />
    </template>
  </NameProvider>
</template>
