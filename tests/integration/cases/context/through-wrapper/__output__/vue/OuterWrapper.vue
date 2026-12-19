<script setup lang="ts">
import NameWrapper from "./NameWrapper.vue";

const { name } = defineProps<{ name: string }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <NameWrapper :name="name">
    <div data-part="outer">
      <slot />
    </div>
  </NameWrapper>
</template>
