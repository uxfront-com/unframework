import { useState } from "react";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/react/Accent";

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
			<p>{log}</p>
		</div>
	);
}
