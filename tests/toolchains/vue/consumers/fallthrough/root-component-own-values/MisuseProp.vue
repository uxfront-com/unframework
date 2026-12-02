<script setup lang="ts">
import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/vue/Accent.vue";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/vue/Wrap.vue";
</script>

<template>
	<div>
		<!-- @uf-expect TS2322 Base.prop:tone -->
		<Accent text="Four" tone="quiet" />
		<!-- @uf-expect TS2322 Base.prop:tone -->
		<Wrap text="Six" tone="quiet" />
	</div>
</template>
