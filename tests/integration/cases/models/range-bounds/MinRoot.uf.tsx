import { ref } from "@uxfront/unframework";

// A slider as its component's root, where most targets print a spread of what the consumer passes.
export default function MinRoot() {
  const low = ref(-50);
  const level = ref(-20);
  return <input type="range" aria-label="Min after, root" v-model={level.value} min={low.value} />;
}
