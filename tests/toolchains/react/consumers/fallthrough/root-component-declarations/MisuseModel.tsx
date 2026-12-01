import { useState } from "react";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/react/Primary";

export function MisuseModel() {
	const [value, setValue] = useState(2);
	// @uf-expect TS2322 Base.model:value
	return <Primary text="One" value={value} onValueChange={setValue} />;
}
