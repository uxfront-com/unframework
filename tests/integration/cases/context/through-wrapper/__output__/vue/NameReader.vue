<script setup lang="ts">
import { NameKey } from "./NameProvider.vue";
import { inject, ref } from "vue";

const none = ref("none");
const name = inject(NameKey, none);
</script>

<template>
  <span data-part="consumer">{{ name }}</span>
</template>
