import { ref } from "@uxfront/unframework";

import LazyRoot from "./LazyRoot.uf.tsx";
import MaxRoot from "./MaxRoot.uf.tsx";
import MinRoot from "./MinRoot.uf.tsx";
import SpreadRoot from "./SpreadRoot.uf.tsx";
import StepRoot from "./StepRoot.uf.tsx";

// Sliders whose models the browser's own bounds, 0 to 100 in steps of 1, would change.
export default function Mixer() {
  const top = ref(200);
  const low = ref(-50);
  const fine = ref(0.5);
  const bounds = ref<{ max: number }>({ max: 200 });
  const level = ref(150);
  const cold = ref(-20);
  const half = ref(2.5);
  return (
    <form aria-label="Mixer">
      <input type="range" aria-label="Max after" v-model={level.value} max={top.value} />
      <input type="range" aria-label="Max before" max={top.value} v-model={level.value} />
      <input type="range" aria-label="Lazy after" v-model_lazy={level.value} max={top.value} />
      <input type="range" aria-label="Lazy before" max={top.value} v-model_lazy={level.value} />
      <input type="range" aria-label="Min after" v-model={cold.value} min={low.value} />
      <input type="range" aria-label="Min before" min={low.value} v-model={cold.value} />
      <input type="range" aria-label="Step after" v-model={half.value} step={fine.value} />
      <input type="range" aria-label="Step before" step={fine.value} v-model={half.value} />
      <input type="range" aria-label="Spread after" v-model={level.value} {...bounds.value} />
      <MaxRoot />
      <LazyRoot />
      <MinRoot />
      <StepRoot />
      <SpreadRoot />
      <output>
        {level.value} {cold.value} {half.value}
      </output>
    </form>
  );
}
