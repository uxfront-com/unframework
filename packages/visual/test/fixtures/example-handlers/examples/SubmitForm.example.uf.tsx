import { ref } from "@uxfront/unframework";

/**
 * A form whose submit handler prevents the native submit, then records it.
 */
export default function SubmitForm() {
	const submitted = ref(false);

	function submit(event: SubmitEvent) {
		event.preventDefault();
		submitted.value = true;
	}

	return (
		<form aria-label="Submit" onSubmit={submit}>
			<button type="submit">Send</button>
			<output>{submitted.value ? "Submitted" : "Not submitted"}</output>
		</form>
	);
}
