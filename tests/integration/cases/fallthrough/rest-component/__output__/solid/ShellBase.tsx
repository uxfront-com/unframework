import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface ShellBaseSlots {
  children?: JSX.Element;
}

export default function ShellBase(
  props: ShellBaseSlots &
    Omit<ComponentProps<"label">, "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["children", "class"]);

  return (
    <label class={props.class ? `shell ${props.class}` : "shell"} {...others}>
      {props.children}
    </label>
  );
}
