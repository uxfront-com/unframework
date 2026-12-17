<script setup lang="ts">
import { useRefusal } from "./useRefusal";
import { onMounted, onUnmounted, ref, shallowRef } from "vue";

const promo = ref("");
const alias = ref("");
const street = ref("");
const city = ref("");
const topics = shallowRef<string[]>(["news"]);
const { refusals } = useRefusal(
  () => promo.value,
  (typed) => {
    if (typed !== "SPRING") {
      promo.value = "";
    }
  },
);

function refuseAlias() {
  alias.value = "";
}

onMounted(() => {
  document.addEventListener("input", refuseAlias);
});

onUnmounted(() => {
  document.removeEventListener("input", refuseAlias);
});

function onFocus() {
  street.value = "";
}

function onClick() {
  topics.value = ["news"];
}
</script>

<template>
  <section aria-label="Signup">
    <input v-model="promo" type="text" aria-label="Promo" />
    <input v-model="alias" type="text" aria-label="Alias" />
    <input v-model.lazy="street" type="text" aria-label="Street" />
    <input v-model="city" type="text" aria-label="City" @focus="onFocus" />
    <select v-model="topics" multiple aria-label="Topics" @click="onClick">
      <option value="news">News</option>
      <option value="offers">Offers</option>
    </select>
    <output>[{{ promo }}] [{{ alias }}] [{{ street }}] [{{ city }}] [{{ topics.join(", ") }}]</output>
    <p>Refusals: {{ refusals }}</p>
  </section>
</template>
