<script setup lang="ts">
import Late from "./Late.vue";

const { name } = defineProps<{ name: string }>();
defineOptions({ inheritAttrs: false });
</script>

<template>
  <Suspense>
    <Late :name="name" v-bind.attr="{ popover: 'auto' }" v-bind="$attrs" />
  </Suspense>
</template>
