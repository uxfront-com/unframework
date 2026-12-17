<script setup lang="ts">
import Frame from "./Frame.vue";
</script>

<template>
  <div>
    <Frame label="Card" :wide="false">
      <template #default>
        <p>Warm light.</p>
      </template>
      <template #title>Sunset</template>
    </Frame>
    <Frame label="Panel" :wide="true">
      <template #default>
        <p>First light.</p>
      </template>
      <template #title>Dawn</template>
    </Frame>
    <Frame label="Empty" :wide="true" />
    <Frame label="Bare" :wide="false" />
  </div>
</template>
