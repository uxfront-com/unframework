<script setup lang="ts">
import Frame from "./Frame.vue";
import PhoneField from "./PhoneField.vue";
import { ref } from "vue";

const note = ref("");
const remark = ref("");
const gift = ref(false);
const size = ref("small");
const floor = ref<number | string>("");
const tag = ref("");
const phone = ref("");

function onInput() {
  note.value = "";
}

function onChange() {
  gift.value = false;
}

function onChange_1() {
  size.value = "small";
}

function onInput_1() {
  if (Number(floor.value) > 10) {
    floor.value = 10;
  }
}

function onInput_2() {
  if (tag.value === "none") {
    tag.value = "";
  }
}

function onInput_3() {
  phone.value = "";
}
</script>

<template>
  <section aria-label="Order">
    <div @input="onInput">
      <input v-model="note" type="text" aria-label="Note" />
    </div>
    <Frame @edited="() => { remark = ''; }">
      <input v-model="remark" type="text" aria-label="Remark" />
    </Frame>
    <div @change="onChange">
      <input v-model="gift" type="checkbox" aria-label="Gift" />
    </div>
    <div @change="onChange_1">
      <select v-model="size" aria-label="Size">
        <option value="small">Small</option>
        <option value="large">Large</option>
      </select>
    </div>
    <div @input="onInput_1">
      <input v-model="floor" type="number" aria-label="Floor" />
    </div>
    <div @input="onInput_2">
      <input v-model.trim="tag" type="text" aria-label="Tag" />
    </div>
    <div @input="onInput_3">
      <PhoneField v-model:number="phone" />
    </div>
    <output>[{{ note }}] [{{ remark }}] [{{ String(gift) }}] [{{ size }}] [{{ phone }}]</output>
  </section>
</template>
