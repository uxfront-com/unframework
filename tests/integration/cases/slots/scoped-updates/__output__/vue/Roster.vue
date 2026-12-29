<script setup lang="ts">
import { shallowRef } from "vue";

interface Member {
  id: string;
  name: string;
  note: string | null;
}

defineSlots<{
  member?(props: { member: Member; note: string | null; index: number; kind: "a" | "b" }): unknown;
}>();

const members = shallowRef<Array<Member>>([
  { id: "x", name: "Xray", note: null },
  { id: "y", name: "Yankee", note: "Away" },
]);

function update(event: SubmitEvent) {
  event.preventDefault();
  members.value = members.value.map((member) =>
    member.id === "x" ? { id: "x", name: "Xenon", note: "Back" } : member,
  );
}
</script>

<template>
  <form class="roster" aria-label="Roster" @submit="update">
    <ul aria-label="Members">
      <li v-for="(member, index) in members" :key="member.id">
        <slot
          name="member"
          :member="member"
          :note="member.note"
          :index="index"
          :kind="member.note ? 'a' : 'b'"
        />
      </li>
    </ul>
    <button type="submit">Update member</button>
  </form>
</template>
