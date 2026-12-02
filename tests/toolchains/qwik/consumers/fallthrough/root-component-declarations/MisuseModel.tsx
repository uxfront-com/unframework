import { component$ } from "@qwik.dev/core";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/qwik/Primary";

export const MisuseModel = component$(() => {
	// @uf-expect TS2322 Base.model:value
	return <Primary text="One" value={2} />;
});
