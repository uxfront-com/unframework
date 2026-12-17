import { ref } from "@uxfront/unframework";

import Trimmed from "./Trimmed.uf.tsx";

// Removes each field in the action that writes its model back.
export default function Removed() {
	const child = ref("");
	const own = ref("");
	const childShown = ref(true);
	const ownShown = ref(true);
	return (
		<section>
			<div
				onInput={() => {
					child.value = "";
					childShown.value = false;
				}}
			>
				{childShown.value ? <Trimmed label="child" v-model:text={child.value} /> : null}
			</div>
			<div
				onInput={() => {
					own.value = "";
					ownShown.value = false;
				}}
			>
				{ownShown.value ? <input aria-label="own" v-model={own.value} /> : null}
			</div>
			<output>{JSON.stringify([child.value, own.value])}</output>
		</section>
	);
}
