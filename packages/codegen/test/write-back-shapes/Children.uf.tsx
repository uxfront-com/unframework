import { ref } from "@uxfront/unframework";

import Clearing from "./Clearing.uf.tsx";
import Exposing from "./Exposing.uf.tsx";
import List from "./List.uf.tsx";
import Relay from "./Relay.uf.tsx";
import Stepper from "./Stepper.uf.tsx";
import Trimmed from "./Trimmed.uf.tsx";
import Watching from "./Watching.uf.tsx";

// Components that hold the control, each with its model written back by other code.
export default function Children() {
	const trimmed = ref("");
	const relayed = ref("");
	const picked = ref("p");
	const steps = ref(0);
	const shared = ref("");
	const rows = ref([
		{ id: 1, text: "" },
		{ id: 2, text: "" },
	]);
	const row = ref("");
	const watched = ref("");
	return (
		<section>
			<div
				onInput={() => {
					trimmed.value = "";
				}}
			>
				<Trimmed label="trimmed" v-model:text={trimmed.value} />
			</div>
			<div
				onInput={() => {
					relayed.value = "";
				}}
			>
				<Relay v-model:text={relayed.value} />
			</div>
			<div
				onChange={() => {
					picked.value = "p";
				}}
			>
				<List v-model:picked={picked.value} />
			</div>
			<Stepper
				v-model:steps={steps.value}
				onClick={() => {
					steps.value = 0;
				}}
			/>
			<input aria-label="shared" v-model={shared.value} />
			<Clearing v-model:text={shared.value} />
			<div
				onInput={() => {
					row.value = "";
				}}
			>
				{rows.value.map((each) => (
					<Trimmed key={each.id} label={`row ${each.id}`} v-model:text={row.value} />
				))}
			</div>
			<Watching v-model:text={watched.value} />
			<Exposing />
			<output>
				{JSON.stringify([
					trimmed.value,
					relayed.value,
					picked.value,
					steps.value,
					shared.value,
					row.value,
					watched.value,
				])}
			</output>
		</section>
	);
}
