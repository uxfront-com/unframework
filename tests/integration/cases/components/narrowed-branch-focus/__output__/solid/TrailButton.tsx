import { type ComponentProps, type JSX, splitProps } from "solid-js";

export default function TrailButton(
  props: { page: number; active: "true" | "false" } & Omit<
    ComponentProps<"button">,
    "page" | "active" | "style"
  > & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["page", "active", "class"]);

  return (
    <button
      type="button"
      class={props.class ? `trail-button ${props.class}` : "trail-button"}
      data-active={props.active}
      {...others}
    >{`Page ${props.page}`}</button>
  );
}
