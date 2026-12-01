import { useState } from "react";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/react/Accent";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/react/Wrap";

export function Consumer() {
	const [log, setLog] = useState("");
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
			<p>{log}</p>
		</div>
	);
}
