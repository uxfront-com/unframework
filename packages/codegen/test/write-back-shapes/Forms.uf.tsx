import { ref } from "@uxfront/unframework";

// Enter commits a lazy field and submits its form in one task.
export default function Forms() {
	const submitted = ref("");
	const pressed = ref("");
	return (
		<section>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					submitted.value = "";
				}}
			>
				<input aria-label="submitted" v-model_lazy={submitted.value} />
			</form>
			<form onSubmit={(event) => event.preventDefault()}>
				<input aria-label="pressed" v-model_lazy={pressed.value} />
				<button
					type="submit"
					onClick={() => {
						pressed.value = "";
					}}
				>
					Send
				</button>
			</form>
			<output>{JSON.stringify([submitted.value, pressed.value])}</output>
		</section>
	);
}
