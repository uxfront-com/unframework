<script setup lang="ts">
import { ref } from "vue";

const { label } = defineProps<{ label: string }>();
defineSlots<{ default?(): unknown }>();

const moved = ref(false);
</script>

<template>
  <div>
    <div v-if="!moved" role="group" :aria-label="`${label} top`">
      <slot />
    </div>
    <button type="button" @click="moved = !moved">Move {{ label }}</button>
    <div v-if="moved" role="group" :aria-label="`${label} bottom`">
      <slot />
    </div>
  </div>
</template>
