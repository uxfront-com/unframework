<script setup lang="ts">
import Names from "./Names.vue";
import Rows from "./Rows.vue";
import { ref, toRef, useTemplateRef } from "vue";

const ordered = ref(true);
const held = ref("");

const fruitsComponent = useTemplateRef<{ $el: HTMLOListElement | HTMLUListElement }>(
  "fruitsComponent",
);
const fruits = toRef(() => fruitsComponent.value?.$el ?? null);

const peopleComponent = useTemplateRef<{ $el: HTMLOListElement | HTMLUListElement }>(
  "peopleComponent",
);
const people = toRef(() => peopleComponent.value?.$el ?? null);

function read() {
  held.value = `${fruits.value?.localName}#${fruits.value?.id}, ${people.value?.localName}#${people.value?.id}`;
}
</script>

<template>
  <section aria-label="Page">
    <Rows
      id="fruits"
      ref="fruitsComponent"
      :rows="[{ name: 'Apple' }, { name: 'Pear' }]"
      :ordered="ordered"
      aria-label="Fruits"
      data-testid="fruits"
    >
      <template #row="{ row }">
        <span>{{ row.name }}</span>
      </template>
    </Rows>
    <Names
      id="people"
      ref="peopleComponent"
      :names="['Ada', 'Grace']"
      :ordered="ordered"
      aria-label="People"
      data-testid="people"
    />
    <button type="button" @click="ordered = !ordered">Toggle</button>
    <button type="button" @click="read">Read refs</button>
    <output aria-label="Refs">{{ held }}</output>
  </section>
</template>
