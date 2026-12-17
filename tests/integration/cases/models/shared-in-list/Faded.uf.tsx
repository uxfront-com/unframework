import { Transition, ref, useTemplateRef } from "@uxfront/unframework";

import OneRowSlot from "./OneRowSlot.uf.tsx";
import TwiceSlot from "./TwiceSlot.uf.tsx";

// The same fields as a transition's child, with a template ref of their own and without.
export default function Faded() {
  const one = ref<number | string>(1);
  const both = ref<number | string>(1);
  const bare = ref<number | string>(1);
  const oneField = useTemplateRef<HTMLInputElement>();
  const bothField = useTemplateRef<HTMLInputElement>();
  const held = ref("");

  return (
    <section aria-label="Faded">
      <OneRowSlot label="Row">
        <Transition name="fade">
          <input type="number" aria-label="One" ref={oneField} v-model={one.value} />
        </Transition>
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <Transition name="fade">
          <input type="number" aria-label="Both" ref={bothField} v-model={both.value} />
        </Transition>
      </TwiceSlot>
      <TwiceSlot label="Bare">
        <Transition name="fade">
          <input type="number" aria-label="Bare" v-model={bare.value} />
        </Transition>
      </TwiceSlot>
      <button type="button" onClick={() => oneField.value?.focus()}>
        Focus
      </button>
      <button type="button" onClick={() => (held.value = bothField.value?.tagName ?? "")}>
        Check
      </button>
      <output>
        [{one.value}] [{both.value}] [{bare.value}] {held.value}
      </output>
    </section>
  );
}
