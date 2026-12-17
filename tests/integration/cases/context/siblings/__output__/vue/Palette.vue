<script setup lang="ts">
import ShadeLabel from "./ShadeLabel.vue";
import Swatch from "./Swatch.vue";
</script>

<template>
  <main>
    <Suspense>
      <Swatch name="red" :ticks="3">
        <ShadeLabel place="First" />
      </Swatch>
    </Suspense>
    <Suspense>
      <Swatch name="blue" :ticks="1">
        <ShadeLabel place="Second" />
      </Swatch>
    </Suspense>
    <ShadeLabel place="Outside" />
  </main>
</template>
