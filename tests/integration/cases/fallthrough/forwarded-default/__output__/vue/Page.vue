<script setup lang="ts">
import Forward from "./Forward.vue";
import ObjectForward from "./ObjectForward.vue";
</script>

<template>
  <div>
    <Forward id="forwarded" data-extra="yes">Run</Forward>
    <ObjectForward id="object" data-extra="yes">Go</ObjectForward>
    <Forward id="empty" data-extra="yes" />
  </div>
</template>
