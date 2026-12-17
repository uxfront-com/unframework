import { KeyedFor } from "./_unframework/KeyedFor";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface OneRowSlotSlots {
  children?: JSX.Element;
}

const rows = ["only"];

export default function OneRowSlot(
  props: { label: string } & OneRowSlotSlots &
    Omit<ComponentProps<"div">, "label" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "children");

  return (
    <div {...others}>
      <KeyedFor each={rows} by={(row) => row}>
        {(row) => (
          <div role="group" aria-label={`${props.label} ${row.value}`}>
            {props.children}
          </div>
        )}
      </KeyedFor>
    </div>
  );
}
