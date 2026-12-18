import { KeyedFor } from "./_unframework/KeyedFor";
import { modelText } from "./_unframework/modelText";
import { selectOptions } from "./_unframework/selectOptions";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";
import { isServer } from "solid-js/web";

export default function OrderForm(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [plain, setPlain] = createSignal("");
  const [trimmed, setTrimmed] = createSignal("");
  const [number, setNumber] = createSignal<string | number>("");
  const [notes, setNotes] = createSignal("");
  const [lazy, setLazy] = createSignal("");
  const [size, setSize] = createSignal("a");
  const [agreed, setAgreed] = createSignal(false);
  const [log, setLog] = createSignal<string[]>([]);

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
          value={plain()}
          onInput={(event) => setPlain(event.currentTarget.value)}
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
          value={untrack(trimmed)}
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
          value={untrack(number)}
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
          value={isServer ? undefined : notes()}
          children={isServer ? notes() : undefined}
          onInput={(event) => setNotes(event.currentTarget.value)}
          ref={textCaret}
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
          value={untrack(lazy)}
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
          ref={(select) => selectOptions(select, size)}
        >
          <option value="a" selected={size() === "a"}>
            a
          </option>
          <option value="b" selected={size() === "b"}>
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
          checked={agreed()}
          onChange={(event) => setAgreed(event.currentTarget.checked)}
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
