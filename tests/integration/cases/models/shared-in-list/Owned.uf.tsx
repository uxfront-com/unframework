import { ref, useTemplateRef } from "@uxfront/unframework";

import OneRowSlot from "./OneRowSlot.uf.tsx";
import TwiceSlot from "./TwiceSlot.uf.tsx";

// Fields with a template ref of their own, in a slot with one copy on the page and with two.
export default function Owned() {
  const one = ref<number | string>(1);
  const both = ref<number | string>(1);
  const story = ref("");
  const oneField = useTemplateRef<HTMLInputElement>();
  const bothField = useTemplateRef<HTMLInputElement>();
  const storyField = useTemplateRef<HTMLTextAreaElement>();
  const held = ref("");

  function check() {
    held.value = [bothField.value?.tagName, storyField.value?.tagName].join(" ");
  }

  return (
    <section aria-label="Owned">
      <OneRowSlot label="Row">
        <input type="number" aria-label="One" ref={oneField} v-model={one.value} />
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <input type="number" aria-label="Both" ref={bothField} v-model={both.value} />
      </TwiceSlot>
      <TwiceSlot label="Pages">
        <textarea aria-label="Story" ref={storyField} v-model_trim={story.value} />
      </TwiceSlot>
      <button type="button" onClick={() => oneField.value?.focus()}>
        Focus
      </button>
      <button type="button" onClick={check}>
        Check
      </button>
      <output>
        [{one.value}] [{both.value}] [{story.value}] {held.value}
      </output>
    </section>
  );
}
