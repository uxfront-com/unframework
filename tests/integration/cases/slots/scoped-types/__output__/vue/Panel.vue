<script setup lang="ts">
import Gauge from "./Gauge.vue";
</script>

<template>
  <section class="panel" aria-label="Panel">
    <Gauge>
      <template #reading="{ size, path, pair, level }">
        <a :href="path" :data-level="level">{{ size }} {{ pair[0] }} {{ pair[1] }}</a>
      </template>
      <template #unit="{ size, count }">
        <b>{{ size }} {{ count }}</b>
      </template>
    </Gauge>
  </section>
</template>
