import Handle from "./Handle";
import Nickname from "./Nickname";
import Town from "./Town";
import { KeyedFor } from "./_unframework/KeyedFor";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";
import { isServer } from "solid-js/web";

export default function Trip(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [city, setCity] = createSignal("");
  const [code, setCode] = createSignal("");
  const [about, setAbout] = createSignal("");
  const [seats, setSeats] = createSignal<number | string>(1);
  const [town, setTown] = createSignal("");
  const [handle, setHandle] = createSignal("");
  const [log, setLog] = createSignal<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  return (
    <section aria-label="Trip" {...props}>
      <label>
        City
        <input
          type="text"
          value={untrack(city)}
          ref={(element) => {
            modelText(city, setCity, { lazy: true })(element);
            element.addEventListener("change", () => record(`city ${city()}`));
          }}
        />
      </label>
      <label>
        Code
        <input
          type="text"
          value={untrack(code)}
          ref={(element) => {
            modelText(code, setCode, { lazy: true })(element);
            element.addEventListener("change", () => {
              setCode(code().toUpperCase());
            });
          }}
        />
      </label>
      <label>
        About
        <textarea
          value={isServer ? undefined : untrack(about)}
          children={isServer ? about() : undefined}
          ref={(element) => {
            modelText(about, setAbout, { lazy: true })(element);
            textCaret(element);
            element.addEventListener("change", () => record(`first about ${about()}`), {
              once: true,
            });
            element.addEventListener("change", () => record(`about ${about()}`));
          }}
        />
      </label>
      <label>
        Seats
        <input
          type="number"
          value={untrack(seats)}
          ref={(element) => {
            modelText(seats, setSeats, { lazy: true, number: true })(element);
            element.addEventListener("change", () => record(`seats ${Number(seats()) + 1}`));
          }}
        />
      </label>
      <Town town={town()} onTownChange={setTown} onHeard={record} />
      <Nickname onHeard={record} onInput={() => record("consumer")} />
      <Handle
        handle={handle()}
        onHandleChange={setHandle}
        onInput={() => record(`handle ${handle()}`)}
      />
      <output>
        {city()}, {code()}, {about()}, {seats()}, {town()}, {handle()}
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
