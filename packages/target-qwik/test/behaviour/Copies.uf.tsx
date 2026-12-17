import { ref } from "@uxfront/unframework";

import CopiesTwice from "./CopiesTwice.uf.tsx";

// Fields whose one `v-model` the page holds more than once, in a list and in a repeated slot.
export default function Copies() {
	const title = ref("");
	const place = ref("Rome");
	const count = ref<number | string>(1);
	const size = ref<number | string>(1);
	const rows = ref(["a", "b"]);
	return (
		<section>
			{rows.value.map((row) => (
				<p key={row}>
					<input aria-label={`Title ${row}`} v-model_trim={title.value} />
					<input aria-label={`Place ${row}`} v-model_lazy={place.value} />
					<input aria-label={`Count ${row}`} v-model_number={count.value} />
				</p>
			))}
			<CopiesTwice>
				<input type="number" aria-label="Size" v-model={size.value} />
			</CopiesTwice>
			<output role="status">
				{title.value},{place.value},{count.value},{size.value}
			</output>
			<button type="button" onClick={() => (rows.value = [...rows.value].reverse())}>
				Reverse
			</button>
			<button type="button" onClick={() => (size.value = 4)}>
				Four
			</button>
		</section>
	);
}
