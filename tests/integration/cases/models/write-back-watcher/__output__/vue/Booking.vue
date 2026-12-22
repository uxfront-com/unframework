<script setup lang="ts">
import { ref, shallowRef, watch } from "vue";

const note = ref("");
const voucher = ref("");
const comment = ref("");
const code = ref("");
const seat = ref("aisle");
const extras = shallowRef<string[]>(["tea"]);
const floor = ref<number | string>("");
const tag = ref("");

watch(note, () => {
  note.value = "";
});

watch(comment, () => {
  comment.value = "";
});

watch(code, () => {
  code.value = "";
});

watch(seat, () => {
  seat.value = "aisle";
});

watch(
  () => extras.value,
  () => {
    if (extras.value.length !== 1) {
      extras.value = ["tea"];
    }
  },
);

watch(floor, () => {
  if (Number(floor.value) > 10) {
    floor.value = 10;
  }
});

watch(tag, () => {
  if (tag.value === "none") {
    tag.value = "";
  }
});

async function refuseVoucher() {
  await Promise.resolve();
  voucher.value = "";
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
  <section aria-label="Booking">
    <input v-model="note" type="text" aria-label="Note" />
    <input v-model="voucher" type="text" aria-label="Voucher" @input="refuseVoucher" />
    <textarea v-model="comment" v-text-caret aria-label="Comment"></textarea>
    <input v-model.lazy="code" type="text" aria-label="Code" />
    <select v-model="seat" aria-label="Seat">
      <option value="aisle">Aisle</option>
      <option value="window">Window</option>
    </select>
    <input v-model="extras" type="checkbox" value="tea" aria-label="Tea" />
    <input v-model="extras" type="checkbox" value="cake" aria-label="Cake" />
    <input v-model="floor" type="number" aria-label="Floor" />
    <input v-model.trim="tag" type="text" aria-label="Tag" />
    <output>[{{ note }}] [{{ voucher }}] [{{ comment }}] [{{ code }}] [{{ seat }}] [{{ extras.join() }}]</output>
  </section>
</template>
