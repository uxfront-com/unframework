<script setup lang="ts">
import Channel from "./Channel.vue";
import Fader from "./Fader.vue";
import LazyFader from "./LazyFader.vue";
import ModelChannel from "./ModelChannel.vue";
import ModelFader from "./ModelFader.vue";
import RestFirst from "./RestFirst.vue";
import { ref, shallowRef } from "vue";

const top = ref(200);
const low = ref(-50);
const fine = ref(0.5);
const bus = ref(150);
const aux = ref(150);
const rows = shallowRef([{ id: 1, top: 199 }]);
</script>

<template>
  <form aria-label="Desk">
    <Fader aria-label="Max, root" :start="150" :max="top" />
    <Fader aria-label="Min, root" :start="-20" :min="low" />
    <Fader aria-label="Step, root" :start="2.5" :step="fine" />
    <Fader aria-label="Static max, root" :start="150" max="200" />
    <LazyFader aria-label="Lazy, root" :start="150" :max="top" />
    <Channel name="Max, rest" :start="150" :max="top" />
    <Channel name="Min, rest" :start="-20" :min="low" />
    <Channel name="Step, rest" :start="2.5" :step="fine" />
    <RestFirst name="Max, rest first" :start="150" :max="top" />
    <Fader
      v-for="row in rows"
      :key="row.id"
      aria-label="Row, root"
      :start="150"
      :max="row.top + 1"
    />
    <ModelFader v-model:value="bus" aria-label="Model, root" :max="top" />
    <ModelChannel v-model:value="aux" name="Model, rest" :max="top" />
    <output>{{ bus }} {{ aux }}</output>
  </form>
</template>
