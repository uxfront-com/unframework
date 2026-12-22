import { KeyedFor } from "./_unframework/KeyedFor";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";
import { isServer } from "solid-js/web";

const rows = ["a", "b"];

export default function Notes(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [title, setTitle] = createSignal("");
  const [place, setPlace] = createSignal("Rome");
  const [count, setCount] = createSignal<number | string>(1);
  const [story, setStory] = createSignal("");

  return (
    <section aria-label="Notes" {...props}>
      <KeyedFor each={rows} by={(row) => row}>
        {(row) => (
          <p>
            <input
              aria-label={`Title ${row.value}`}
              value={untrack(title)}
              ref={modelText(title, setTitle, { trim: true })}
            />
            <input
              aria-label={`Place ${row.value}`}
              value={untrack(place)}
              ref={modelText(place, setPlace, { lazy: true })}
            />
            <input
              aria-label={`Count ${row.value}`}
              value={untrack(count)}
              ref={modelText(count, setCount, { number: true })}
            />
            <textarea
              aria-label={`Story ${row.value}`}
              value={isServer ? undefined : untrack(story)}
              children={isServer ? story() : undefined}
              ref={(field) => {
                modelText(story, setStory, { trim: true })(field);
                textCaret(field);
              }}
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
