import { defineModel } from "@uxfront/unframework";

// Writes its model on a click, an event that starts an action.
export default function Stepper() {
	const steps = defineModel<number>("steps", { default: 0 });
	return (
		<button
			type="button"
			aria-label="steps"
			onClick={() => {
				steps.value++;
			}}
		>
			{steps.value}
		</button>
	);
}
