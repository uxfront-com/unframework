import { ref } from "@uxfront/unframework";

// A slider as its component's root, which takes its bound from an object it spreads.
export default function SpreadRoot() {
  const bounds = ref<{ max: number }>({ max: 200 });
  const level = ref(150);
  return <input type="range" aria-label="Spread after, root" v-model={level.value} {...bounds.value} />;
}
