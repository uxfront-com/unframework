import { defineModel } from "@uxfront/unframework";

import WriteBackPlain from "./WriteBackPlain.uf.tsx";

// A component that passes its model on to the one at its root.
export default function WriteBackPass() {
	const text = defineModel<string>("text", { default: "" });
	return <WriteBackPlain v-model:value={text.value} />;
}
