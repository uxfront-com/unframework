<script setup lang="ts">
import Alias from "./Alias.vue";
import { ref } from "vue";

const keys = ref(0);
const city = ref("");
const notes = ref("");
const guest = ref("");
const nights = ref<number | string>(0);
const alias = ref("");
const team = ref("Core");

function onClick() {
  city.value = "Porto";
  alias.value = "Ada";
}

const vTextCaret = {
  mounted(element: HTMLTextAreaElement) {
    const text = element.value;
    element.value = "";
    element.value = text;
  },
};
</script>

<template>
  <form aria-label="Booking">
    <label>City <input v-model.lazy="city" type="text" :data-keys="keys" @keyup="keys += 1" /></label>
    <label>Notes <textarea
      v-model.lazy="notes"
      v-text-caret
      :data-keys="keys"
      @keyup="keys += 1"
    ></textarea></label>
    <label>Guest <input v-model.trim="guest" type="text" :data-keys="keys" @keyup="keys += 1" /></label>
    <label>Nights <input v-model.number="nights" type="text" :data-keys="keys" @keyup="keys += 1" /></label>
    <Alias v-model:value="alias" aria-label="Alias" :data-keys="keys" @keyup="() => (keys += 1)" />
    <Alias v-model:value="team" aria-label="Team" :data-keys="keys" />
    <button type="button" @click="onClick">Suggest</button>
    <output>[{{ city }}] [{{ notes }}] [{{ guest }}] [{{ nights }}] [{{ alias }}] {{ keys }}</output>
  </form>
</template>
