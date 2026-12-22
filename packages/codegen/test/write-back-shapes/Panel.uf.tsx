import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Panel() {
	const slots = defineSlots<{ default?(): Element }>();
	return <div>{slots.default?.()}</div>;
}
