import { createSignal } from "solid-js";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/solid2/Primary";

export function MisuseModel() {
	const [value, setValue] = createSignal(2);
	// @uf-expect TS2322 Base.model:value
	return <Primary text="One" value={value()} onValueChange={setValue} />;
}
