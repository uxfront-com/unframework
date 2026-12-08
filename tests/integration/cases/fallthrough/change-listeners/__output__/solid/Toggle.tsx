import { type ComponentProps, type JSX, splitProps } from "solid-js";

export default function Toggle(
  props: { label: string } & Omit<ComponentProps<"input">, "label" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["label", "class"]);

  return (
    <input
      type="checkbox"
      class={props.class ? `toggle ${props.class}` : "toggle"}
      aria-label={props.label}
      {...others}
    />
  );
}
