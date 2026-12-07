<script setup lang="ts">
import Toggle from "./Toggle.vue";
import { computed, useTemplateRef } from "vue";

const { label } = defineProps<{ label: string }>();

const toggleComponent = useTemplateRef<{ ufElement: HTMLElementTagNameMap["input"] | null }>(
  "toggleComponent",
);

defineExpose({ ufElement: computed(() => toggleComponent.value?.ufElement ?? null) });
</script>

<template>
  <Toggle ref="toggleComponent" size="lg" :label="label" class="primary" />
</template>
