<script setup lang="ts">
const { label } = defineProps<{ label: string }>();
const emit = defineEmits<{ toggled: [] }>();
defineOptions({ inheritAttrs: false });
</script>

<template>
  <input
    type="checkbox"
    class="box"
    :aria-label="label"
    title="Box's own"
    @change="emit('toggled')"
    v-bind="$attrs"
  />
</template>
