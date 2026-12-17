import { ref } from "@uxfront/unframework";

import Trimmed from "./Trimmed.uf.tsx";

// State with the names the targets give what shows a model again.
export default function Names() {
	const showModel = ref("");
	const track = ref("");
	const value = ref("");
	const passModel = ref("");
	const showChildModel = ref("");
	const modelText = ref("");
	return (
		<section
			onInput={() => {
				showModel.value = "";
				track.value = "";
				value.value = "";
				passModel.value = "";
				showChildModel.value = "";
				modelText.value = "";
			}}
		>
			<input aria-label="showModel" v-model={showModel.value} />
			<input aria-label="track" v-model={track.value} />
			<input aria-label="modelText" v-model={modelText.value} />
			<Trimmed label="value" v-model:text={value.value} />
			<Trimmed label="passModel" v-model:text={passModel.value} />
			<Trimmed label="showChildModel" v-model:text={showChildModel.value} />
			<output>
				{JSON.stringify([
					showModel.value,
					track.value,
					value.value,
					passModel.value,
					showChildModel.value,
					modelText.value,
				])}
			</output>
		</section>
	);
}
