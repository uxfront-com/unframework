import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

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
    Omit<ComponentProps<"label">, "town" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "onHeard", "town", "onTownChange");

  const [localTown, setLocalTown] = createState<string>("");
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
        value={/* @static */ untrack(town)}
        ref={[
          modelText(town, setTown, { lazy: true }),
          (element) => element.addEventListener("change", () => props.onHeard?.(`town ${town()}`)),
        ]}
      />
    </label>
  );
}
