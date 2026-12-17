<script setup lang="ts">
import GuestField from "./GuestField.vue";
import { ref } from "vue";

const guest = ref("");
const terms = ref(false);
const dish = ref("soup");
const seat = ref("aisle");

function onChange() {
  terms.value = false;
}

function onChange_1() {
  dish.value = "soup";
}

function onChange_2() {
  seat.value = "aisle";
}
</script>

<template>
  <section aria-label="Meal">
    <GuestField v-model:name="guest" @input="() => { guest = ''; }" />
    <input v-model="terms" type="checkbox" aria-label="Terms" @change="onChange" />
    <input v-model="dish" type="radio" name="dish" value="soup" aria-label="Soup" />
    <input
      v-model="dish"
      type="radio"
      name="dish"
      value="salad"
      aria-label="Salad"
      @change="onChange_1"
    />
    <select v-model="seat" aria-label="Seat" @change="onChange_2">
      <option value="aisle">Aisle</option>
      <option value="window">Window</option>
    </select>
    <output>[{{ guest }}] [{{ String(terms) }}] [{{ dish }}] [{{ seat }}]</output>
  </section>
</template>
