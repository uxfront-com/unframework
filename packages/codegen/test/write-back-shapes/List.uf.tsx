import { defineModel } from "@uxfront/unframework";

export default function List() {
	const picked = defineModel<string>("picked", { default: "p" });
	return (
		<select aria-label="picked" v-model={picked.value}>
			<option value="p">p</option>
			<option value="q">q</option>
		</select>
	);
}
