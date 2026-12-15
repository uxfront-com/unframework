import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

export interface FiltersEvents {
  onHeard?: (line: string) => void;
}

export default function Filters(
  props: FiltersEvents & Omit<ComponentProps<"fieldset">, "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["onHeard"]);

  const [muted, setMuted] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const [alias, setAlias] = createSignal("");

  return (
    <fieldset {...others}>
      <legend>Filters</legend>
      <label>
        <input
          type="checkbox"
          checked={muted()}
          ref={(element) => {
            element.addEventListener("change", () => setMuted(element.checked));
            element.addEventListener("change", () => props.onHeard?.(`muted ${muted()}`));
            element.addEventListener("change", () => props.onHeard?.(`first muted ${muted()}`), {
              once: true,
            });
          }}
        />
        Muted
      </label>
      <label>
        Query
        <input
          type="text"
          ref={(element) => {
            element.addEventListener("input", () => setQuery(element.value));
            element.addEventListener("input", () => props.onHeard?.(`first query ${query()}`), {
              once: true,
            });
            element.addEventListener("input", () => props.onHeard?.(`query ${query()}`));
          }}
          value={query()}
        />
      </label>
      <label>
        Alias
        <input
          type="text"
          value={untrack(alias)}
          ref={(element) => {
            modelText(alias, setAlias, { trim: true })(element);
            element.addEventListener("input", () => props.onHeard?.(`first alias ${alias()}`), {
              once: true,
            });
          }}
        />
      </label>
      <p>
        {String(muted())}, {query()}, {alias()}
      </p>
    </fieldset>
  );
}
