<script setup lang="ts">
import Base from "./Base.vue";
import type { Tone } from "./tone";
import { shallowRef } from "vue";

const { text } = defineProps<{ text: string }>();
const emit = defineEmits<{ pressed: [] }>();

const mood = shallowRef<Tone>("loud");
</script>

<template>
  <Base :text="text" :tone="mood" @click="() => emit('pressed')" />
</template>
