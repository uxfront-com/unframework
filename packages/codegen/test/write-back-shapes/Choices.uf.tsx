import { ref } from "@uxfront/unframework";

// Choices whose own listener, an option's, or one around them writes the model back.
export default function Choices() {
	const names = ["soup", "salad"];
	const sizes = [1, 2];
	const name = ref("soup");
	const size = ref(1);
	const bare = ref("left");
	const list = ref("p");
	const option = ref("p");
	const many = ref<string[]>(["p"]);
	const twice = ref(false);
	return (
		<section>
			<div
				onChange={() => {
					name.value = "soup";
				}}
			>
				{names.map((each) => (
					<input
						key={each}
						type="radio"
						name="name"
						aria-label={each}
						value={each}
						v-model={name.value}
					/>
				))}
			</div>
			<div
				onChange={() => {
					size.value = 1;
				}}
			>
				{sizes.map((each) => (
					<input
						key={each}
						type="radio"
						name="size"
						aria-label={`size ${each}`}
						value={each}
						v-model={size.value}
					/>
				))}
			</div>
			<div
				onChange={() => {
					bare.value = "left";
				}}
			>
				<input type="radio" aria-label="left" value="left" v-model={bare.value} />
				<input type="radio" aria-label="right" value="right" v-model={bare.value} />
			</div>
			<select
				size="3"
				aria-label="list"
				v-model={list.value}
				onClick={() => {
					list.value = "p";
				}}
			>
				<option value="p">p</option>
				<option value="q">q</option>
			</select>
			<select size="3" aria-label="option" v-model={option.value}>
				<option value="p">p</option>
				<option
					value="q"
					onClick={() => {
						option.value = "p";
					}}
				>
					q
				</option>
			</select>
			<div
				role="toolbar"
				tabindex="0"
				onClick={() => {
					many.value = ["p"];
				}}
				onKeydown={() => {
					many.value = ["p"];
				}}
			>
				<select multiple aria-label="many" v-model={many.value}>
					<option value="p">p</option>
					<option value="q">q</option>
				</select>
			</div>
			<input
				type="checkbox"
				aria-label="twice"
				v-model={twice.value}
				onDblclick={() => {
					twice.value = true;
				}}
			/>
			<output>
				{JSON.stringify([
					name.value,
					size.value,
					bare.value,
					list.value,
					option.value,
					many.value,
					twice.value,
				])}
			</output>
		</section>
	);
}
