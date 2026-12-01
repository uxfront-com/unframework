import { $, component$ } from "@qwik.dev/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/qwik/Accent";

export const MisuseEvent = component$(() => {
	const track = $((count: string) => count.length);
	// @uf-expect TS2322 Base.event:click
	return <Accent text="Four" onClick$={track} />;
});
