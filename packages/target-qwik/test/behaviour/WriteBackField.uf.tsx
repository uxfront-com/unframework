import { defineModel } from "@uxfront/unframework";

// A text root with a listener of its own, which may write its model back.
export default function WriteBackField({ reset = false }: { reset?: boolean }) {
	const value = defineModel<string>("value", { default: "" });
	return (
		<input
			v-model={value.value}
			onInput={() => {
				if (reset) value.value = "";
			}}
		/>
	);
}
