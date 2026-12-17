import { defineModel } from "@uxfront/unframework";

// The model's name is not its variable's: Angular gives the input an alias.
export default function Trimmed({ label }: { label: string }) {
	const own = defineModel<string>("text", { default: "" });
	return <input aria-label={label} v-model_trim={own.value} />;
}
