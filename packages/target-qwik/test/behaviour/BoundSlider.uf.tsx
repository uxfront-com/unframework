import { ref } from "@uxfront/unframework";

/** A slider as its component's root: a native consumer may pass its bounds, and its `value`. */
export default function BoundSlider() {
	const level = ref(40);
	return <input type="range" aria-label="Level" v-model={level.value} />;
}
