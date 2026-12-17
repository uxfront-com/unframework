import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { clearedRef } from "./_unframework/clearedRef";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Owned(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [one, setOne] = createState<number | string>(1);
  const [both, setBoth] = createState<number | string>(1);
  const [story, setStory] = createState("");
  let oneField: HTMLInputElement | null = null;
  let bothField: HTMLInputElement | null = null;
  let storyField: HTMLTextAreaElement | null = null;
  const [held, setHeld] = createState("");

  function check() {
    setHeld([bothField?.tagName, storyField?.tagName].join(" "));
  }

  return (
    <section aria-label="Owned" {...props}>
      <OneRowSlot label="Row">
        <input
          type="number"
          aria-label="One"
          ref={[
            clearedRef(
              (element) => {
                oneField = element;
              },
              () => {
                oneField = null;
              },
            ),
            modelText(one, setOne, { number: true }),
          ]}
          value={/* @static */ untrack(one)}
        />
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <input
          type="number"
          aria-label="Both"
          ref={[
            clearedRef(
              (element) => {
                bothField = element;
              },
              () => {
                bothField = null;
              },
            ),
            modelText(both, setBoth, { number: true }),
          ]}
          value={/* @static */ untrack(both)}
        />
      </TwiceSlot>
      <TwiceSlot label="Pages">
        <textarea
          aria-label="Story"
          ref={[
            clearedRef(
              (element) => {
                storyField = element;
              },
              () => {
                storyField = null;
              },
            ),
            modelText(story, setStory, { trim: true }),
            textCaret,
          ]}
          value={/* @static */ untrack(story)}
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
