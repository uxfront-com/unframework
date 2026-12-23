import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function TagEditor(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [alias, setAlias] = createState("");
  const [seats, setSeats] = createState<number | string>("");
  const [label, setLabel] = createState("");
  const [code, setCode] = createState("");
  const [limit, setLimit] = createState<number | string>(1);
  const [owner, setOwner] = createState("");
  const [edits, setEdits] = createState(0);

  return (
    <section aria-label="Tag editor" {...props}>
      <div>
        <label>
          Alias
          <input
            type="text"
            value={/* @static */ untrack(alias)}
            ref={modelText(alias, setAlias, { trim: true })}
            onInput={() => {
              setAlias("");
            }}
          />
        </label>
      </div>
      <div>
        <label>
          Seats
          <input
            type="number"
            value={/* @static */ untrack(seats)}
            ref={modelText(seats, setSeats, { number: true })}
            onInput={() => {
              if (Number(seats()) > 10) setSeats(10);
            }}
          />
        </label>
      </div>
      <div>
        <label>
          Label
          <input
            type="text"
            value={/* @static */ untrack(label)}
            onInput={() => {
              setEdits(edits() + 1);
            }}
            ref={[
              modelText(label, setLabel, { lazy: true }),
              (element) =>
                element.addEventListener("change", () => {
                  setLabel("");
                }),
            ]}
          />
        </label>
      </div>
      <div>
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
      </div>
      <div>
        <label>
          Limit
          <input
            type="number"
            value={/* @static */ untrack(limit)}
            ref={[
              modelText(limit, setLimit, { lazy: true, number: true }),
              (element) =>
                element.addEventListener("change", () => {
                  setLimit(Math.min(Number(limit()), 10));
                }),
            ]}
          />
        </label>
      </div>
      <div>
        <label>
          Owner
          <input
            type="text"
            value={/* @static */ untrack(owner)}
            ref={modelText(owner, setOwner, { lazy: true })}
            onBlur={() => {
              setOwner("");
            }}
          />
        </label>
      </div>
      <output>
        [{alias()}] [{seats()}] [{label()}] [{code()}] [{limit()}] [{owner()}]
      </output>
      <p>Edits: {edits()}</p>
    </section>
  );
}
