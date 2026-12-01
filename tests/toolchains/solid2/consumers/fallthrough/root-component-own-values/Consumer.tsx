import { createSignal } from "solid-js";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/solid2/Accent";

export function Consumer() {
	const [log, setLog] = createSignal("");
	return (
		<div>
			<Accent
				text="Four"
				tone={undefined}
				onPressed={() => setLog("pressed")}
				onClick={(count) => setLog(String(count))}
			/>
			<Accent text="Five" />
			<p>{log()}</p>
		</div>
	);
}
