import { defineExpose, ref } from "@uxfront/unframework";

export default function Clearable() {
	const text = ref("");
	function clear() {
		text.value = "";
	}
	defineExpose({ clear });
	return (
		<label>
			Exposed
			<input aria-label="exposed" v-model={text.value} />
			<span>[{text.value}]</span>
		</label>
	);
}
