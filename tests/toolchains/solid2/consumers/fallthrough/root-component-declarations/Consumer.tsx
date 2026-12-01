import { createSignal } from "solid-js";

import Launch from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/solid2/Launch";
import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/solid2/Primary";

export function Consumer() {
	const [value, setValue] = createSignal("ready");
	const [got, setGot] = createSignal(0);
	return (
		<div>
			<Primary
				text="One"
				tone="loud"
				value={value()}
				onValueChange={setValue}
				onClick={(count) => setGot(count)}
			/>
			<Launch text="Two" tone="soft" onClick={(count) => setGot(count + 1)} />
			<p>{got()}</p>
		</div>
	);
}
