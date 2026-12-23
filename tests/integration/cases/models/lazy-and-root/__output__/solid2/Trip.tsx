import Handle from "./Handle";
import Nickname from "./Nickname";
import Town from "./Town";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Trip(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [city, setCity] = createState("");
  const [code, setCode] = createState("");
  const [about, setAbout] = createState("");
  const [seats, setSeats] = createState<number | string>(1);
  const [town, setTown] = createState("");
  const [handle, setHandle] = createState("");
  const [log, setLog] = createState<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  return (
    <section aria-label="Trip" {...props}>
      <label>
        City
        <input
          type="text"
          value={/* @static */ untrack(city)}
          ref={[
            modelText(city, setCity, { lazy: true }),
            (element) => element.addEventListener("change", () => record(`city ${city()}`)),
          ]}
        />
      </label>
      <label>
        Code
        <input
          type="text"
          value={/* @static */ untrack(code)}
          ref={[
            modelText(code, setCode, { lazy: true }),
            (element) =>
              element.addEventListener("change", () => {
                setCode(code().toUpperCase());
              }),
          ]}
        />
      </label>
      <label>
        About
        <textarea
          value={/* @static */ untrack(about)}
          ref={[
            modelText(about, setAbout, { lazy: true }),
            textCaret,
            (element) => {
              element.addEventListener("change", () => record(`first about ${about()}`), {
                once: true,
              });
              element.addEventListener("change", () => record(`about ${about()}`));
            },
          ]}
        />
      </label>
      <label>
        Seats
        <input
          type="number"
          value={/* @static */ untrack(seats)}
          ref={[
            modelText(seats, setSeats, { lazy: true, number: true }),
            (element) =>
              element.addEventListener("change", () => record(`seats ${Number(seats()) + 1}`)),
          ]}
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
