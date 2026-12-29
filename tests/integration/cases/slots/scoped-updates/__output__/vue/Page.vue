<script setup lang="ts">
import Roster from "./Roster.vue";
import { ref } from "vue";

const last = ref("none");

function pick(name: string) {
  last.value = name;
}
</script>

<template>
  <section class="page" aria-label="Page">
    <Roster>
      <template #member="{ member, note, index, kind }">
        <span
          :data-name="`member-${member.id}`"
          :data-kind="kind"
          :title="member.name"
        >{{ index + 1 }}. {{ member.name }} <em v-if="note">{{ note.toUpperCase() }}</em><i
          v-else
        >No note</i><input type="text" :aria-label="`Reply to ${member.id}`" /><button
          type="button"
          @click="pick(member.name)"
        >Pick {{ member.id }}</button></span>
      </template>
    </Roster>
    <output>{{ last }}</output>
  </section>
</template>
