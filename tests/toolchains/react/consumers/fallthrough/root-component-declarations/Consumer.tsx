import { useState } from "react";

import Launch from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/react/Launch";
import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/react/Primary";

export function Consumer() {
	const [value, setValue] = useState("ready");
	const [got, setGot] = useState(0);
	return (
		<div>
			<Primary
				text="One"
				tone="loud"
				value={value}
				onValueChange={setValue}
				onClick={(count) => setGot(count)}
			/>
			<Launch text="Two" tone="soft" onClick={(count) => setGot(count + 1)} />
			<p>{got}</p>
		</div>
	);
}
