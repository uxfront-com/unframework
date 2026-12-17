<script setup lang="ts">
import { ShadeKey } from "./Swatch.vue";
import { inject } from "vue";

const { place } = defineProps<{ place: string }>();

const shade = inject(ShadeKey, "none");
</script>

<template>
  <p>{{ place }}: {{ shade }}</p>
</template>
