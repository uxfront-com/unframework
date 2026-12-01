import { KeyedFor } from "./_unframework/KeyedFor";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface RowsSlots {
  children?: JSX.Element;
}

export default function Rows(
  props: { items: string[] } & RowsSlots &
    Omit<ComponentProps<"ul">, "items" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "items", "children", "class");

  return (
    <ul class={props.class ? `rows ${props.class}` : "rows"} aria-label="Rows" {...others}>
      <KeyedFor each={props.items} by={(item) => item}>
        {(item) => (
          <li>
            {item.value} {props.children}
          </li>
        )}
      </KeyedFor>
    </ul>
  );
}
