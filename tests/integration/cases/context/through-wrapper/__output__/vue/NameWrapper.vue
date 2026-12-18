<script setup lang="ts">
import NameProvider from "./NameProvider.vue";

const { name } = defineProps<{ name: string }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <NameProvider :name="name">
    <slot />
  </NameProvider>
</template>
