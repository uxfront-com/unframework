import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import Leaf from "./Leaf.uf.tsx";

export default function Forward() {
	const slots = defineSlots<{ default?(): Element }>();
	return <Leaf class="from-forward">{slots.default?.()}</Leaf>;
}
