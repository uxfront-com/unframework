<script setup lang="ts">
import TrailButton from "./TrailButton.vue";

export type Stop = { kind: "gap"; key: string } | { kind: "page"; key: string; page: number };

export interface PageTrailProps {
  lead: Stop;
  stops: Stop[];
  current: number;
}

const { lead, stops, current } = defineProps<PageTrailProps>();
</script>

<template>
  <nav class="page-trail" aria-label="Pages">
    <span v-if="lead.kind === 'gap'">…</span>
    <TrailButton v-else :page="lead.page" :active="lead.page === current ? 'true' : 'false'" />
    <span v-if="lead.kind === 'gap'">…</span>
    <button
      v-else
      type="button"
      :class="lead.page === current ? 'on' : 'off'"
    >{{ `Go to ${lead.page}` }}</button>
    <span v-if="lead.kind === 'gap'">…</span>
    <button
      v-else
      type="button"
    ><b>{{ lead.page === current ? "here" : "there" }}</b>{{ ` at ${lead.page}` }}</button>
    <ul>
      <li v-for="stop in stops" :key="stop.key">
        <span v-if="stop.kind === 'gap'">…</span>
        <TrailButton v-else :page="stop.page" :active="stop.page === current ? 'true' : 'false'" />
        <span v-if="stop.kind === 'gap'">…</span>
        <button
          v-else
          type="button"
          :class="stop.page === current ? 'on' : 'off'"
        >{{ `Go to ${stop.page}` }}</button>
        <span v-if="stop.kind === 'gap'">…</span>
        <button
          v-else
          type="button"
        ><b>{{ stop.page === current ? "here" : "there" }}</b>{{ ` at ${stop.page}` }}</button>
      </li>
    </ul>
  </nav>
</template>
