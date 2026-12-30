import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export default function TrailButton(
  props: { page: number; active: "true" | "false" } & Omit<
    ComponentProps<"button">,
    "page" | "active" | "class" | "style"
  > & { class?: string; style?: JSX.CSSProperties },
) {
  const others = omit(props, "page", "active", "class");

  return (
    <button
      type="button"
      class={props.class ? `trail-button ${props.class}` : "trail-button"}
      data-active={props.active}
      {...others}
    >{`Page ${props.page}`}</button>
  );
}
