import { ref } from "@uxfront/unframework";

import MovedSlot from "./MovedSlot.uf.tsx";
import OneRowSlot from "./OneRowSlot.uf.tsx";
import TwiceSlot from "./TwiceSlot.uf.tsx";

// A number field in a slot the child may render more than once, a model for each child.
export default function Slots() {
  const both = ref<number | string>(1);
  const one = ref<number | string>(1);
  const moved = ref<number | string>(1);
  return (
    <section aria-label="Slots">
      <TwiceSlot label="Twice">
        <input type="number" aria-label="Both" v-model={both.value} />
      </TwiceSlot>
      <OneRowSlot label="Row">
        <input type="number" aria-label="One" v-model={one.value} />
      </OneRowSlot>
      <MovedSlot label="Place">
        <input type="number" aria-label="Moved" v-model={moved.value} />
      </MovedSlot>
      <output>
        [{both.value}] [{one.value}] [{moved.value}]
      </output>
    </section>
  );
}
