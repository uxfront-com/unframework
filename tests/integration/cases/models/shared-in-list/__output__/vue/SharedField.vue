<script setup lang="ts">
import Faded from "./Faded.vue";
import Grid from "./Grid.vue";
import Notes from "./Notes.vue";
import Owned from "./Owned.vue";
import Rows from "./Rows.vue";
import Slots from "./Slots.vue";

export interface SharedFieldProps {
  part: "rows" | "notes" | "grid" | "slots" | "owned" | "faded";
}

const { part } = defineProps<SharedFieldProps>();
</script>

<template>
  <main>
    <Rows v-if="part === 'rows'" />
    <Notes v-if="part === 'notes'" />
    <Grid v-if="part === 'grid'" />
    <Slots v-if="part === 'slots'" />
    <Owned v-if="part === 'owned'" />
    <Faded v-if="part === 'faded'" />
  </main>
</template>
