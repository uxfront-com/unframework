<script setup lang="ts">
import Accent from "./Accent.vue";

const { text } = defineProps<{ text: string }>();
</script>

<template>
  <Accent :text="text" />
</template>
