import { defineEmits } from "@uxfront/unframework";

// A checkbox as the root, whose own listener says whether the click is prevented by then.
export default function PressBox({ label }: { label: string }) {
	const emit = defineEmits<{ press: [prevented: boolean] }>();
	return (
		<input
			type="checkbox"
			aria-label={label}
			onClick={(event) => emit("press", event.defaultPrevented)}
		/>
	);
}
