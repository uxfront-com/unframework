import { ref } from "@uxfront/unframework";

/**
 * Text that follows a checkbox, through the example's own state.
 */
export default function CheckboxText() {
	const checked = ref(false);

	function update(event: Event) {
		checked.value = (event.currentTarget as HTMLInputElement).checked;
	}

	return (
		<label>
			<input type="checkbox" onChange={update} /> Box
			<output>{checked.value ? "Checked" : "Unchecked"}</output>
		</label>
	);
}
