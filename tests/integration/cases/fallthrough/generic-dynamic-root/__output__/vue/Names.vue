<script setup lang="ts">
import Rows from "./Rows.vue";

const { names, ordered = undefined } = defineProps<{ names: string[]; ordered?: boolean }>();
</script>

<template>
  <Rows :rows="names" :ordered="ordered" class="names">
    <template #row="{ row }">
      <span>{{ row }}</span>
    </template>
  </Rows>
</template>
