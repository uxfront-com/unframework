import { $, component$ } from "@qwik.dev/core";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/qwik/Primary";

export const MisuseEvent = component$(() => {
	const track = $((count: string) => count.length);
	// @uf-expect TS2322 Base.event:click
	return <Primary text="One" onClick$={track} />;
});
