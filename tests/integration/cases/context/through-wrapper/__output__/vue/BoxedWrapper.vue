<script setup lang="ts">
import NameProvider from "./NameProvider.vue";

const { name } = defineProps<{ name: string }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <NameProvider :name="name">
    <div data-part="box">
      <slot />
    </div>
  </NameProvider>
</template>
