import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface BoxEvents {
  onToggled?: () => void;
}

export default function Box(
  props: { label: string } & BoxEvents &
    Omit<ComponentProps<"input">, "label" | "style" | "onChange"> & {
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const [, rest] = splitProps(props, ["label", "onToggled", "class", "onChange"]);

  return (
    <input
      type="checkbox"
      class={props.class ? `box ${props.class}` : "box"}
      aria-label={props.label}
      title="Box's own"
      onChange={(event) => {
        props.onToggled?.();
        props.onChange?.(event);
      }}
      {...rest}
    />
  );
}
