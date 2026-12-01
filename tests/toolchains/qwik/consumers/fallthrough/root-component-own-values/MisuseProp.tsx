import { component$ } from "@qwik.dev/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/qwik/Accent";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/qwik/Wrap";

export const MisuseProp = component$(() => {
	// @uf-expect TS2322 Base.prop:tone
	return <Accent text="Four" tone="quiet" />;
});

export const MisuseWrapProp = component$(() => {
	// @uf-expect TS2322 Base.prop:tone
	return <Wrap text="Six" tone="quiet" />;
});
