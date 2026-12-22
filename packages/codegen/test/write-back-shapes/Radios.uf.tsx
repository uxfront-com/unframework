import { ref } from "@uxfront/unframework";

// Radios of one name in no form and in a form, and a group whose form one of them joins from outside,
// through its `form` attribute.
export default function Radios() {
	const loose = ref("soup");
	const inside = ref("salad");
	const joined = ref("salad");
	return (
		<section>
			<div
				onChange={() => {
					loose.value = "soup";
				}}
			>
				<input
					type="radio"
					name="dish"
					aria-label="loose soup"
					value="soup"
					v-model={loose.value}
				/>
				<input
					type="radio"
					name="dish"
					aria-label="loose salad"
					value="salad"
					v-model={loose.value}
				/>
			</div>
			<form>
				<input
					type="radio"
					name="dish"
					aria-label="inside soup"
					value="soup"
					v-model={inside.value}
				/>
				<input
					type="radio"
					name="dish"
					aria-label="inside salad"
					value="salad"
					v-model={inside.value}
				/>
			</form>
			<div
				onChange={() => {
					joined.value = "salad";
				}}
			>
				<form id="joined">
					<input
						type="radio"
						name="drink"
						aria-label="joined soup"
						value="soup"
						v-model={joined.value}
					/>
				</form>
				<input
					type="radio"
					name="drink"
					form="joined"
					aria-label="joined salad"
					value="salad"
					v-model={joined.value}
				/>
			</div>
			<output>{JSON.stringify([loose.value, inside.value, joined.value])}</output>
		</section>
	);
}
