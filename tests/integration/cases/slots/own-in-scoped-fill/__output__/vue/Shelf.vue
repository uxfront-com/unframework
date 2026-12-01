<script setup lang="ts">
import Card from "./Card.vue";

const { filled } = defineProps<{ filled: boolean }>();
</script>

<template>
  <section class="shelf">
    <Card v-if="filled" label="Filled">
      <template #default>Own text</template>
      <template #hint>Own hint</template>
    </Card>
    <Card v-else label="Empty" />
  </section>
</template>
