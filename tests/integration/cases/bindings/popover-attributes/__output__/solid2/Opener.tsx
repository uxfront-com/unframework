import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export default function Opener(
  props: { label: string } & Omit<ComponentProps<"button">, "label" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label");

  return (
    <button type="button" {...others}>
      {props.label}
    </button>
  );
}
