<script setup lang="ts">
import Primary from "./Primary.vue";

const { text } = defineProps<{ text: string }>();
</script>

<template>
  <Primary :text="text" />
</template>
