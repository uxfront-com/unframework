<script setup lang="ts">
import NameProvider from "./NameProvider.vue";

const { name } = defineProps<{ name: string }>();
const slots = defineSlots<{ default?(): unknown }>();
</script>

<template>
  <NameProvider :name="name">
    <template v-if="slots.default" #default>
      <slot />
    </template>
  </NameProvider>
</template>
