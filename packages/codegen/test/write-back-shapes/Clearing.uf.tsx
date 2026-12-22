import { defineModel, watch } from "@uxfront/unframework";

// Clears the state its consumer also binds to a field.
export default function Clearing() {
	const text = defineModel<string>("text", { default: "" });
	watch(
		() => text.value,
		() => {
			text.value = "";
		},
	);
	return <p>{text.value}</p>;
}
