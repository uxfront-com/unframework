import { defineModel } from "@uxfront/unframework";

import Trimmed from "./Trimmed.uf.tsx";

// Passes its model on to a child of its own.
export default function Relay() {
	const text = defineModel<string>("text", { default: "" });
	return <Trimmed label="relayed" v-model:text={text.value} />;
}
