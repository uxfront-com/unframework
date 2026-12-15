import { ref } from "@uxfront/unframework";

type Draft = string | null;

// Text fields whose model becomes `null` or `undefined`: by a button, or by the field's own listener.
export default function NullText() {
	const note = ref<string | null>(null);
	const memo = ref<string>();
	const draft = ref<Draft>("Plan");
	const refused = ref<string | null>(null);
	return (
		<div>
			<input aria-label="Note" v-model={note.value} />
			<textarea aria-label="Memo" v-model={memo.value} />
			<input aria-label="Draft" v-model={draft.value} />
			<input
				aria-label="Refused"
				v-model={refused.value}
				onInput={() => {
					refused.value = null;
				}}
			/>
			<button
				type="button"
				onClick={() => {
					note.value = null;
					memo.value = undefined;
					draft.value = null;
				}}
			>
				Clear
			</button>
			<p role="status">
				{[note.value, memo.value, draft.value, refused.value].map((text) => String(text)).join(",")}
			</p>
		</div>
	);
}
