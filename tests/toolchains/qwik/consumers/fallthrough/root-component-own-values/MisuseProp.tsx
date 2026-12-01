import { component$ } from "@qwik.dev/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/qwik/Accent";

export const MisuseProp = component$(() => {
	// @uf-expect TS2322 Base.prop:tone
	return <Accent text="Four" tone="quiet" />;
});
