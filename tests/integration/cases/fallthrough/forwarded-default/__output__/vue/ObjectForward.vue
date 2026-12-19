<script setup lang="ts">
import Leaf from "./Leaf.vue";

defineSlots<{ default?(): unknown }>();
</script>

<template>
  <Leaf class="from-forward">
    <slot />
  </Leaf>
</template>
