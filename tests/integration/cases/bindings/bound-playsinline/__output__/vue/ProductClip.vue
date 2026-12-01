<script setup lang="ts">
export interface ProductClipProps {
  inline: boolean;
}

const { inline } = defineProps<ProductClipProps>();
</script>

<template>
  <figure class="product-clip">
    <video :playsinline="inline" width="320" height="180" aria-label="Product clip"></video>
    <figcaption>The desk, assembled in two minutes.</figcaption>
  </figure>
</template>
