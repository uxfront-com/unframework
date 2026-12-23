import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function TagEditor(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [alias, setAlias] = createSignal("");
  const [seats, setSeats] = createSignal<number | string>("");
  const [label, setLabel] = createSignal("");
  const [code, setCode] = createSignal("");
  const [limit, setLimit] = createSignal<number | string>(1);
  const [owner, setOwner] = createSignal("");
  const [edits, setEdits] = createSignal(0);

  return (
    <section aria-label="Tag editor" {...props}>
      <div>
        <label>
          Alias
          <input
            type="text"
            value={untrack(alias)}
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
            value={untrack(seats)}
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
            value={untrack(label)}
            onInput={() => {
              setEdits(edits() + 1);
            }}
            ref={(element) => {
              modelText(label, setLabel, { lazy: true })(element);
              element.addEventListener("change", () => {
                setLabel("");
              });
            }}
          />
        </label>
      </div>
      <div>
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
      </div>
      <div>
        <label>
          Limit
          <input
            type="number"
            value={untrack(limit)}
            ref={(element) => {
              modelText(limit, setLimit, { lazy: true, number: true })(element);
              element.addEventListener("change", () => {
                setLimit(Math.min(Number(limit()), 10));
              });
            }}
          />
        </label>
      </div>
      <div>
        <label>
          Owner
          <input
            type="text"
            value={untrack(owner)}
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
