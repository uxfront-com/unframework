import { ref } from "@uxfront/unframework";

// A slider as its component's root, where most targets print a spread of what the consumer passes.
export default function StepRoot() {
  const fine = ref(0.5);
  const level = ref(2.5);
  return <input type="range" aria-label="Step after, root" v-model={level.value} step={fine.value} />;
}
