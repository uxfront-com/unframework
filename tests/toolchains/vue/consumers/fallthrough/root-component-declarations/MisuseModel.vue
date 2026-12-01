<script setup lang="ts">
import { ref } from "vue";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/vue/Primary.vue";

const value = ref(2);
</script>

<template>
	<!-- @uf-expect TS2322 Base.model:value -->
	<Primary text="One" v-model:value="value" />
</template>
