<script setup lang="ts">
const checked = defineModel<boolean>("checked", { default: false });

function toggleOnEnter(event: KeyboardEvent) {
  if (event.key === "Enter") checked.value = !checked.value;
}
</script>

<template>
  <input v-model="checked" type="checkbox" role="switch" @keydown="toggleOnEnter" />
</template>
