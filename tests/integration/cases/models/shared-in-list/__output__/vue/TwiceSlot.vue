<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <div>
    <div role="group" :aria-label="`${label} first`">
      <slot />
    </div>
    <div role="group" :aria-label="`${label} second`">
      <slot />
    </div>
  </div>
</template>
