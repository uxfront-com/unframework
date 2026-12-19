<script lang="ts">
import type { InjectionKey, Ref } from "vue";

export const NameKey: InjectionKey<Ref<string>> = Symbol("uf.through-wrapper.name");
</script>

<script setup lang="ts">
import { computed, provide } from "vue";

const { name } = defineProps<{ name: string }>();
defineSlots<{ default?(): unknown; title?(): unknown }>();

const value = computed(() => name);

provide(NameKey, value);
</script>

<template>
  <div data-part="provider">
    <slot name="title" />
    <slot />
  </div>
</template>
