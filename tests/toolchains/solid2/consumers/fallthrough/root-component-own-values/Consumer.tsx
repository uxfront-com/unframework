import { createSignal } from "solid-js";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/solid2/Accent";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/solid2/Wrap";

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
			<Wrap text="Six" tone="soft" />
			<p>{log()}</p>
		</div>
	);
}
