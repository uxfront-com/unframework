import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface ShellBaseSlots {
  children?: JSX.Element;
}

export default function ShellBase(
  props: ShellBaseSlots &
    Omit<ComponentProps<"label">, "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "children", "class");

  return (
    <label class={props.class ? `shell ${props.class}` : "shell"} {...others}>
      {props.children}
    </label>
  );
}
