import { component$ } from "@qwik.dev/core";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/qwik/Primary";

export const MisuseProp = component$(() => {
	// @uf-expect TS2322 Base.prop:tone
	return <Primary text="One" tone="quiet" />;
});
