import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export default function Panel(
  props: { label: string } & Omit<ComponentProps<"div">, "label" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const rest = omit(props, "label");

  return (
    <div popover="auto" {...rest}>
      {props.label}
    </div>
  );
}
