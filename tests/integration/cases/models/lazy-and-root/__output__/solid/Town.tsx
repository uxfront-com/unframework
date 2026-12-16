import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

export interface TownEvents {
  onHeard?: (line: string) => void;
}

export interface TownModels {
  town?: string;
  onTownChange?: (value: string) => void;
}

export default function Town(
  props: TownEvents &
    TownModels &
    Omit<ComponentProps<"label">, "town" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["onHeard", "town", "onTownChange"]);

  const [localTown, setLocalTown] = createSignal<string>("");
  const town = () => (props.town === undefined ? localTown() : props.town);

  function setTown(next: string) {
    setLocalTown(next);
    props.onTownChange?.(next);
  }

  return (
    <label {...others}>
      Town
      <input
        type="text"
        value={untrack(town)}
        ref={(element) => {
          modelText(town, setTown, { lazy: true })(element);
          element.addEventListener("change", () => props.onHeard?.(`town ${town()}`));
        }}
      />
    </label>
  );
}
