<script lang="ts">
import type { InjectionKey } from "vue";

export const ShadeKey: InjectionKey<string> = Symbol("uf.shade");
</script>

<script setup lang="ts">
import { loadShade } from "./api";
import { provide } from "vue";

const { name, ticks } = defineProps<{ name: string; ticks: number }>();
defineSlots<{ default?(): unknown }>();

const shade = await loadShade(name, ticks);

provide(ShadeKey, name);
</script>

<template>
  <section :aria-label="shade">
    <slot />
  </section>
</template>
