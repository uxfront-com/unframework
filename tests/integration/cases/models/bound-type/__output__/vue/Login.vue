<script setup lang="ts">
import Field from "./Field.vue";
import { ref } from "vue";

const secret = ref("");
const type = ref<"password" | "text">("password");

function keepFocus(event: MouseEvent) {
  event.preventDefault();
}

function toggle() {
  type.value = type.value === "password" ? "text" : "password";
}
</script>

<template>
  <form aria-label="Sign in">
    <Field v-model:value="secret" label="Password" :type="type" />
    <button
      type="button"
      @mousedown="keepFocus"
      @click="toggle"
    >{{ type === "password" ? "Show password" : "Hide password" }}</button>
    <output>{{ secret }}</output>
  </form>
</template>
