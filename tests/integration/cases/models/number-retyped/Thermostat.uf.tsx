import { ref } from "@uxfront/unframework";

import Offset from "./Offset.uf.tsx";

// Each number field holds a number, and the person types another over it. The browser reads a
// half-typed `-` or `2e` as no text, and `1.` on macOS, so the model is empty until it is whole.
export default function Thermostat() {
  const temp = ref<number | string>(1);
  const step = ref<number | string>(1);
  const limit = ref<number | string>(1);
  const offset = ref<number | string>(1);
  const edits = ref(0);

  return (
    <section aria-label="Thermostat">
      <label>
        Temperature
        <input type="number" v-model={temp.value} />
      </label>
      <label>
        Step
        <input type="number" v-model={step.value} onInput={() => { edits.value = edits.value + 1; }} />
      </label>
      <label>
        Limit
        <input type="number" v-model_lazy={limit.value} onInput={() => { edits.value = edits.value + 1; }} />
      </label>
      <Offset v-model:offset={offset.value} />
      <output>
        [{temp.value}] [{step.value}] [{limit.value}] [{offset.value}] {typeof temp.value}
      </output>
      <p>Edits: {edits.value}</p>
      <button type="button" onClick={() => { temp.value = 10; }}>Ten</button>
    </section>
  );
}
