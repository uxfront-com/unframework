import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// The default slot in two places at once, and in a third that comes and goes.
export default function CopiesTwice() {
	const slots = defineSlots<{ default?(): Element }>();
	const more = ref(false);
	return (
		<div>
			<p>{slots.default?.()}</p>
			<p>{slots.default?.()}</p>
			{more.value && <p>{slots.default?.()}</p>}
			<button type="button" onClick={() => (more.value = !more.value)}>
				More
			</button>
		</div>
	);
}
