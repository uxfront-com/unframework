import { component$, useSignal } from "@qwik.dev/core";

import Launch from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/qwik/Launch";
import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/qwik/Primary";

export const Consumer = component$(() => {
	const value = useSignal("ready");
	const got = useSignal(0);
	return (
		<div>
			<Primary
				text="One"
				tone="loud"
				value={value.value}
				onValueChange$={(next) => (value.value = next)}
				onClick$={(count) => (got.value = count)}
			/>
			<Launch text="Two" tone="soft" onClick$={(count) => (got.value = count + 1)} />
			<p>{got.value}</p>
		</div>
	);
});
