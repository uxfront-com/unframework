<script setup lang="ts">
import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/vue/Accent.vue";
</script>

<template>
	<!-- @uf-expect TS2322 Base.event:click -->
	<Accent text="Four" @click="(count: string) => count.length" />
</template>
