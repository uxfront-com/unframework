import { ref } from "@uxfront/unframework";

import WriteBackField from "./WriteBackField.uf.tsx";
import WriteBackPass from "./WriteBackPass.uf.tsx";
import WriteBackPlain from "./WriteBackPlain.uf.tsx";

// Controls whose own listener, or their consumer's, writes the model back to what it was.

export default function WriteBacks() {
	const agree = ref(false);
	const picks = ref<string[]>([]);
	const rows = ref<string[]>([]);
	const plan = ref("monthly");
	const size = ref("s");
	const sizes = ref<string[]>(["s"]);
	const late = ref("");
	const inner = ref("");
	const outer = ref("");
	const loose = ref("");
	const passed = ref("");
	const trimmed = ref("");
	const seen = ref("");

	return (
		<section aria-label="Write backs">
			<div>
				<input
					type="checkbox"
					aria-label="agree"
					v-model={agree.value}
					onChange={() => {
						agree.value = false;
					}}
				/>
				<input
					type="checkbox"
					aria-label="picks"
					value="a"
					v-model={picks.value}
					onChange={() => {
						picks.value = [];
					}}
				/>
				{["x", "y"].map((row) => (
					<input
						key={row}
						type="checkbox"
						aria-label={row}
						value={row}
						v-model={rows.value}
						onChange={() => {
							rows.value = [];
						}}
					/>
				))}
			</div>
			<div
				onChange={() => {
					seen.value = plan.value;
				}}
			>
				<input type="radio" name="plan" aria-label="monthly" value="monthly" v-model={plan.value} />
				<input
					type="radio"
					name="plan"
					aria-label="yearly"
					value="yearly"
					v-model={plan.value}
					onChange={() => {
						plan.value = "monthly";
					}}
				/>
			</div>
			<div>
				<select
					aria-label="size"
					v-model={size.value}
					onChange={() => {
						size.value = "s";
					}}
				>
					<option value="s">S</option>
					<option value="m">M</option>
				</select>
				<select
					aria-label="sizes"
					multiple
					v-model={sizes.value}
					onChange={() => {
						sizes.value = ["s"];
					}}
				>
					<option value="s">S</option>
					<option value="m">M</option>
				</select>
			</div>
			<div>
				<input
					type="text"
					aria-label="late"
					v-model={late.value}
					onInput={async () => {
						await Promise.resolve();
						late.value = "";
					}}
				/>
				<input
					type="text"
					aria-label="trimmed"
					v-model_trim={trimmed.value}
					onInput={() => {
						trimmed.value = "";
					}}
				/>
				<WriteBackField aria-label="inner" reset={true} v-model:value={inner.value} />
				<WriteBackPlain
					aria-label="outer"
					v-model:value={outer.value}
					onInput={() => {
						outer.value = "";
					}}
				/>
				<WriteBackField
					aria-label="loose"
					v-model:value={loose.value}
					onInput={() => {
						loose.value = "";
					}}
				/>
				<WriteBackPass
					aria-label="passed"
					v-model:text={passed.value}
					onInput={() => {
						passed.value = "";
					}}
				/>
			</div>
			<output>{seen.value}</output>
		</section>
	);
}
