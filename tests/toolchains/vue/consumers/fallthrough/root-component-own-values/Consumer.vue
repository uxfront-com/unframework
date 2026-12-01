<script setup lang="ts">
import { ref } from "vue";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/vue/Accent.vue";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/vue/Wrap.vue";

const log = ref("");
</script>

<template>
	<div>
		<Accent
			text="Four"
			:tone="undefined"
			@pressed="log = 'pressed'"
			@click="(count: number) => (log = String(count))"
		/>
		<Accent text="Five" />
		<Wrap text="Six" tone="soft" />
		<p>{{ log }}</p>
	</div>
</template>
