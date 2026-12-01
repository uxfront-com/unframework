import { component$, useSignal } from "@qwik.dev/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/qwik/Accent";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/qwik/Wrap";

export const Consumer = component$(() => {
	const log = useSignal("");
	return (
		<div>
			<Accent
				text="Four"
				tone={undefined}
				onPressed$={() => (log.value = "pressed")}
				onClick$={(count) => (log.value = String(count))}
			/>
			<Accent text="Five" />
			<Wrap text="Six" tone="soft" />
			<p>{log.value}</p>
		</div>
	);
});
