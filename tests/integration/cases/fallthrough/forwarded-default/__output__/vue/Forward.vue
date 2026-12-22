<script setup lang="ts">
import Leaf from "./Leaf.vue";

const slots = defineSlots<{ default?(): unknown }>();
</script>

<template>
  <Leaf class="from-forward">
    <template v-if="slots.default" #default>
      <slot />
    </template>
  </Leaf>
</template>
