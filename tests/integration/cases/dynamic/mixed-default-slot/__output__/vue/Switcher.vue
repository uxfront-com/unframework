<script setup lang="ts">
import Plain from "./Plain.vue";
import Rows from "./Rows.vue";
import { ref } from "vue";

const wide = ref(false);
</script>

<template>
  <section aria-label="Switcher">
    <component :is="wide ? Rows : Plain" :items="['one', 'two']">
      <em>fill</em>
    </component>
    <button type="button" @click="wide = !wide">Switch</button>
  </section>
</template>
