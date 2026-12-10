import { component$ } from "@qwik.dev/core";

import Card from "../../../../../integration/cases/slots/presence/__output__/qwik/Card";

export const MisuseSlot = component$(() => {
	// @uf-expect TS2322 Card.slot:default
	return <Card label="Full" default$={(row: string) => <p>{row}</p>} />;
});
