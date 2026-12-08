import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export default function Toggle(
  props: { label: string } & Omit<ComponentProps<"input">, "label" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "class");

  return (
    <input
      type="checkbox"
      class={props.class ? `toggle ${props.class}` : "toggle"}
      aria-label={props.label}
      {...others}
    />
  );
}
