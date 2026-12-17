import { ref, useTemplateRef } from "@uxfront/unframework";

import Panel from "./Panel.uf.tsx";

// A field wherever a template can hold one, each written back by a listener.
export default function Places() {
	const filled = ref("");
	const branch = ref("");
	const reffed = ref("");
	const nullable = ref<string | null>(null);
	const released = ref("");
	const shown = ref(true);
	const field = useTemplateRef<HTMLInputElement>();
	return (
		<section>
			<Panel>
				<input
					aria-label="filled"
					v-model={filled.value}
					onInput={() => {
						filled.value = "";
					}}
				/>
			</Panel>
			<button
				type="button"
				onClick={() => {
					shown.value = !shown.value;
				}}
			>
				Toggle
			</button>
			<div
				onInput={() => {
					branch.value = "";
				}}
			>
				{shown.value ? <input aria-label="branch" v-model={branch.value} /> : null}
			</div>
			<input
				ref={field}
				aria-label="reffed"
				v-model={reffed.value}
				onInput={() => {
					if (field.value) {
						reffed.value = "";
					}
				}}
			/>
			<div
				onInput={() => {
					nullable.value = null;
				}}
			>
				<input aria-label="nullable" v-model={nullable.value} />
			</div>
			<input
				aria-label="released"
				v-model={released.value}
				onKeyup={() => {
					released.value = "";
				}}
			/>
			<output>
				{JSON.stringify([filled.value, branch.value, reffed.value, nullable.value, released.value])}
			</output>
		</section>
	);
}
