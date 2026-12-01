<script setup lang="ts">
import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/vue/Primary.vue";
</script>

<template>
	<!-- @uf-expect TS2322 Base.event:click -->
	<Primary text="One" @click="(count: string) => count.length" />
</template>
