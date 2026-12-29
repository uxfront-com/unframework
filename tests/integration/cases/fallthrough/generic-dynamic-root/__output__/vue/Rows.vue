<script setup lang="ts" generic="Row">
import RowsBase from "./RowsBase.vue";

const { rows, ordered = undefined } = defineProps<{ rows: Row[]; ordered?: boolean }>();
defineSlots<{ row?(props: { row: Row }): unknown }>();
</script>

<template>
  <RowsBase :rows="rows" :ordered="ordered" class="rows">
    <template #row="{ row }">
      <slot name="row" :row="row" />
    </template>
  </RowsBase>
</template>
