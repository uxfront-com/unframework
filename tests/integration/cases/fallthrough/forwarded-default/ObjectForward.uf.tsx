import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import Leaf from "./Leaf.uf.tsx";

export default function ObjectForward() {
	const slots = defineSlots<{ default?(): Element }>();
	return <Leaf class="from-forward">{{ default: () => slots.default?.() }}</Leaf>;
}
