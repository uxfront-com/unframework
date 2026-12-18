import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Leaf() {
	const slots = defineSlots<{ default?(): Element }>();
	return (
		<button type="button" data-part="leaf">
			{slots.default?.() ?? "Empty"}
		</button>
	);
}
