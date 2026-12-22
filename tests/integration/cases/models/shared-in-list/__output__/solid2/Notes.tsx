import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

const rows = ["a", "b"];

export default function Notes(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [title, setTitle] = createState("");
  const [place, setPlace] = createState("Rome");
  const [count, setCount] = createState<number | string>(1);
  const [story, setStory] = createState("");

  return (
    <section aria-label="Notes" {...props}>
      <KeyedFor each={rows} by={(row) => row}>
        {(row) => (
          <p>
            <input
              aria-label={`Title ${row.value}`}
              value={/* @static */ untrack(title)}
              ref={modelText(title, setTitle, { trim: true })}
            />
            <input
              aria-label={`Place ${row.value}`}
              value={/* @static */ untrack(place)}
              ref={modelText(place, setPlace, { lazy: true })}
            />
            <input
              aria-label={`Count ${row.value}`}
              value={/* @static */ untrack(count)}
              ref={modelText(count, setCount, { number: true })}
            />
            <textarea
              aria-label={`Story ${row.value}`}
              value={/* @static */ untrack(story)}
              ref={[modelText(story, setStory, { trim: true }), textCaret]}
            />
          </p>
        )}
      </KeyedFor>
      <output>
        [{title()}] [{place()}] [{count()}] [{story()}]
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
