import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, onCleanup, untrack } from "solid-js";
import { isServer } from "solid-js/web";

export default function Owned(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [one, setOne] = createSignal<number | string>(1);
  const [both, setBoth] = createSignal<number | string>(1);
  const [story, setStory] = createSignal("");
  let oneField: HTMLInputElement | null = null;
  let bothField: HTMLInputElement | null = null;
  let storyField: HTMLTextAreaElement | null = null;
  const [held, setHeld] = createSignal("");

  function check() {
    setHeld([bothField?.tagName, storyField?.tagName].join(" "));
  }

  return (
    <section aria-label="Owned" {...props}>
      <OneRowSlot label="Row">
        <input
          type="number"
          aria-label="One"
          ref={(element) => {
            oneField = element;
            onCleanup(() => {
              oneField = null;
            });
            modelText(one, setOne, { number: true })(element);
          }}
          value={untrack(one)}
        />
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <input
          type="number"
          aria-label="Both"
          ref={(element) => {
            bothField = element;
            onCleanup(() => {
              bothField = null;
            });
            modelText(both, setBoth, { number: true })(element);
          }}
          value={untrack(both)}
        />
      </TwiceSlot>
      <TwiceSlot label="Pages">
        <textarea
          aria-label="Story"
          ref={(element) => {
            storyField = element;
            onCleanup(() => {
              storyField = null;
            });
            modelText(story, setStory, { trim: true })(element);
            textCaret(element);
          }}
          value={isServer ? undefined : untrack(story)}
          children={isServer ? story() : undefined}
        />
      </TwiceSlot>
      <button type="button" onClick={() => oneField?.focus()}>
        Focus
      </button>
      <button type="button" onClick={check}>
        Check
      </button>
      <output>
        [{one()}] [{both()}] [{story()}] {held()}
      </output>
    </section>
  );
}

/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function textCaret(field: HTMLTextAreaElement) {
  const text = field.value;
  field.value = "";
  field.value = text;
}
