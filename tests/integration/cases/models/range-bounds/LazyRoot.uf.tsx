import { ref } from "@uxfront/unframework";

// A slider as its component's root, where most targets print a spread of what the consumer passes.
export default function LazyRoot() {
  const top = ref(200);
  const level = ref(150);
  return <input type="range" aria-label="Lazy after, root" v-model_lazy={level.value} max={top.value} />;
}
