import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export interface MovedSlotSlots {
  children?: JSX.Element;
}

export default function MovedSlot(
  props: { label: string } & MovedSlotSlots &
    Omit<ComponentProps<"div">, "label" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "children");

  const [moved, setMoved] = createState(false);

  return (
    <div {...others}>
      <Show when={!moved()}>
        <div role="group" aria-label={`${props.label} top`}>
          {props.children}
        </div>
      </Show>
      <button type="button" onClick={() => setMoved(!moved())}>
        Move {props.label}
      </button>
      <Show when={moved()}>
        <div role="group" aria-label={`${props.label} bottom`}>
          {props.children}
        </div>
      </Show>
    </div>
  );
}
