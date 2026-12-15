import { type ComponentProps, type JSX, splitProps } from "solid-js";

export default function Panel(
  props: { label: string } & Omit<ComponentProps<"div">, "label" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, rest] = splitProps(props, ["label"]);

  return (
    <div popover="auto" {...rest}>
      {props.label}
    </div>
  );
}
