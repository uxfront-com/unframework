<script setup lang="ts">
import Launch from "./Launch.vue";
import Primary from "./Primary.vue";
import { ref } from "vue";

const one = ref("ready");
const two = ref("ready");
const got = ref(0);

function reset() {
  one.value = "reset";
  two.value = "reset";
}
</script>

<template>
  <div role="toolbar" aria-label="Actions">
    <Primary v-model:value="one" text="One" tone="loud" @click="(count) => (got = count)" />
    <Launch v-model:value="two" text="Two" tone="loud" @click="(count) => (got = count + 1)" />
    <Primary text="Three" />
    <p>Got {{ got }}, one {{ one }}, two {{ two }}</p>
    <button type="button" @click="reset">Reset</button>
  </div>
</template>
