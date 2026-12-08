import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface BoxEvents {
  onPress?: () => void;
}

export default function Box(
  props: { label: string } & BoxEvents &
    Omit<ComponentProps<"input">, "label" | "style" | "onClick"> & {
      style?: JSX.CSSProperties;
      onClick?: Extract<ComponentProps<"input">["onClick"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["label", "onPress", "onClick"]);

  return (
    <input
      type="checkbox"
      aria-label={props.label}
      onClick={(event) => {
        props.onPress?.();
        props.onClick?.(event);
      }}
      {...others}
    />
  );
}
