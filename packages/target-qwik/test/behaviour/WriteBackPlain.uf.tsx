import { defineModel } from "@uxfront/unframework";

// A text root with no listener of its own.
export default function WriteBackPlain() {
	const value = defineModel<string>("value", { default: "" });
	return <input v-model={value.value} />;
}
