import { ref } from "@uxfront/unframework";

// A listener that can write the models back, and leaves what the person enters alone.
export default function Typing() {
	const signed = ref<number | string>("");
	const spaced = ref("");
	const late = ref("kept");
	const cleared = ref("");
	return (
		<section>
			<div
				onInput={() => {
					if (signed.value === 99) {
						signed.value = "";
					}
					if (spaced.value === "none") {
						spaced.value = "";
					}
				}}
			>
				<input type="number" aria-label="signed" v-model={signed.value} />
				<input aria-label="spaced" v-model_trim={spaced.value} />
			</div>
			<div
				onFocusin={() => {
					late.value = "kept";
				}}
			>
				<input aria-label="late" v-model_lazy={late.value} />
				<button type="button">Next</button>
			</div>
			<div
				onChange={() => {
					cleared.value = "";
				}}
			>
				<input aria-label="cleared" v-model_lazy={cleared.value} />
			</div>
			<output>{JSON.stringify([signed.value, spaced.value, late.value, cleared.value])}</output>
		</section>
	);
}
