import { component$ } from "@qwik.dev/core";

import Card from "../../../../../integration/cases/slots/presence/__output__/qwik/Card";

// `Card` tests whether its default slot is filled, so a consumer passes it as `default$`, whose
// presence the card reads (ADR-0144).
export const Consumer = component$(() => {
	return (
		<>
			<Card label="Full" title$={() => <h3>Weather</h3>} default$={() => <p>Sunny, 21°</p>} />
			<Card label="Bare" />
		</>
	);
});
