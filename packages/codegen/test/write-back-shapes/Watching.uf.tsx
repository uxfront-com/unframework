import { defineModel, watch } from "@uxfront/unframework";

// Writes its own model back from its own watcher.
export default function Watching() {
	const text = defineModel<string>("text", { default: "" });
	watch(
		() => text.value,
		() => {
			text.value = "";
		},
	);
	return <input aria-label="watched" v-model={text.value} />;
}
