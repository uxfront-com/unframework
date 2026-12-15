<script setup lang="ts">
import LateInput from "./LateInput.vue";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <Suspense>
    <LateInput hint="Late" v-bind.attr="{ popovertarget: 'tips' }" v-bind="$attrs" />
  </Suspense>
</template>
