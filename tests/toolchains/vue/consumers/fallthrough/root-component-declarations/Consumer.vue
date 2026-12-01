<script setup lang="ts">
import { ref } from "vue";

import Launch from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/vue/Launch.vue";
import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/vue/Primary.vue";

const value = ref("ready");
const got = ref(0);
</script>

<template>
	<div>
		<Primary
			text="One"
			tone="loud"
			v-model:value="value"
			@click="(count: number) => (got = count)"
		/>
		<Launch text="Two" tone="soft" @click="(count: number) => (got = count + 1)" />
		<p>{{ got }}</p>
	</div>
</template>
