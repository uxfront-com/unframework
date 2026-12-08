// Doc comments on the members of a props type, in another module and written in place.

import type { Documented } from "./documented.ts";

export function Imported(props: Documented) {
	return props;
}

export function InPlace(props: { /** @group Appearance */ tone?: string; plain?: string }) {
	return props;
}
