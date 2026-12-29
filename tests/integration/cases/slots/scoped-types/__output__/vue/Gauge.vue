<script setup lang="ts">
import { computed, ref } from "vue";

defineSlots<{
  reading?(props: {
    size: `${number}px`;
    path: `/users/${string}`;
    pair: [string, number];
    level: "low" | "high";
  }): unknown;
  unit?(props: { size: `${number}px`; count: number }): unknown;
}>();

const width = ref(10);
const user = ref("x");
const doubled = computed(() => width.value * 2);
</script>

<template>
  <div class="gauge">
    <p>
      <slot
        name="reading"
        :size="`${width}px`"
        :path="`/users/${user}`"
        :pair="[user, width]"
        :level="width > 10 ? 'high' : 'low'"
      />
    </p>
    <p>
      <slot name="unit" :size="width > 10 ? `${width}px` : '0px'" :count="doubled" />
    </p>
    <button type="button" @click="width = 20">Grow</button>
  </div>
</template>
