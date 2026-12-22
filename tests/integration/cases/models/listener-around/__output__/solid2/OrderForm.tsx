import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import { modelChecked } from "./_unframework/modelChecked";
import { modelText } from "./_unframework/modelText";
import { selectOptions } from "./_unframework/selectOptions";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function OrderForm(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [plain, setPlain] = createState("");
  const [trimmed, setTrimmed] = createState("");
  const [number, setNumber] = createState<string | number>("");
  const [notes, setNotes] = createState("");
  const [lazy, setLazy] = createState("");
  const [size, setSize] = createState("a");
  const [agreed, setAgreed] = createState(false);
  const [log, setLog] = createState<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  return (
    <section aria-label="Order" {...props}>
      <div
        onInput={() => {
          record(`plain ${plain()}`);
          setPlain("");
        }}
      >
        <input
          type="text"
          aria-label="Plain"
          value={/* @static */ untrack(plain)}
          ref={modelText(plain, setPlain, {})}
        />
      </div>
      <div
        onInput={() => {
          record(`trimmed ${trimmed()}`);
          setTrimmed("");
        }}
      >
        <input
          type="text"
          aria-label="Trimmed"
          value={/* @static */ untrack(trimmed)}
          ref={modelText(trimmed, setTrimmed, { trim: true })}
        />
      </div>
      <div
        onInput={() => {
          record(`number ${number()}`);
          setNumber("");
        }}
      >
        <input
          type="text"
          aria-label="Number"
          value={/* @static */ untrack(number)}
          ref={modelText(number, setNumber, { number: true })}
        />
      </div>
      <div
        onInput={() => {
          record(`notes ${notes()}`);
          setNotes("");
        }}
      >
        <textarea
          aria-label="Notes"
          value={/* @static */ untrack(notes)}
          ref={[modelText(notes, setNotes, {}), textCaret]}
        />
      </div>
      <div
        onChange={() => {
          record(`lazy ${lazy()}`);
          setLazy("");
        }}
      >
        <input
          type="text"
          aria-label="Lazy"
          value={/* @static */ untrack(lazy)}
          ref={modelText(lazy, setLazy, { lazy: true })}
        />
      </div>
      <div
        onChange={() => {
          record(`size ${size()}`);
          setSize("a");
        }}
      >
        <select
          aria-label="Size"
          onChange={(event) => setSize(event.currentTarget.value)}
          ref={selectOptions(size)}
        >
          <option value="a" selected={/* @static */ untrack(() => size() === "a")}>
            a
          </option>
          <option value="b" selected={/* @static */ untrack(() => size() === "b")}>
            b
          </option>
        </select>
      </div>
      <div
        onChange={() => {
          record(`agreed ${agreed()}`);
          setAgreed(false);
        }}
      >
        <input
          type="checkbox"
          aria-label="Agreed"
          checked={/* @static */ untrack(agreed)}
          onChange={(event) => setAgreed(event.currentTarget.checked)}
          ref={modelChecked(agreed)}
        />
      </div>
      <output>
        [{plain()}] [{trimmed()}] [{number()}] [{notes()}] [{lazy()}] [{size()}] [
        {agreed() ? "yes" : "no"}]
      </output>
      <ol aria-label="Log">
        <KeyedFor each={log()} by={(line, index) => index}>
          {(line) => <li>{line.value}</li>}
        </KeyedFor>
      </ol>
    </section>
  );
}

/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function textCaret(field: HTMLTextAreaElement) {
  const text = field.value;
  field.value = "";
  field.value = text;
}
