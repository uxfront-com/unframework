import { type ComponentProps, type JSX, Show, createSignal, splitProps } from "solid-js";

export interface MovedSlotSlots {
  children?: JSX.Element;
}

export default function MovedSlot(
  props: { label: string } & MovedSlotSlots &
    Omit<ComponentProps<"div">, "label" | "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["label", "children"]);

  const [moved, setMoved] = createSignal(false);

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
