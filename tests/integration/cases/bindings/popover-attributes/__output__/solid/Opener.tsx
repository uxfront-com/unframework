import { type ComponentProps, type JSX, splitProps } from "solid-js";

export default function Opener(
  props: { label: string } & Omit<ComponentProps<"button">, "label" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["label"]);

  return (
    <button type="button" {...others}>
      {props.label}
    </button>
  );
}
