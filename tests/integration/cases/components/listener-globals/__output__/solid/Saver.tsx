import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface SaverEvents {
  onSave?: (label: string) => void;
}

export default function Saver(
  props: { label: string } & SaverEvents &
    Omit<ComponentProps<"button">, "label" | "style" | "onClick"> & {
      style?: JSX.CSSProperties;
      onClick?: Extract<ComponentProps<"button">["onClick"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["label", "onSave", "onClick"]);

  return (
    <button
      type="button"
      onClick={(event) => {
        props.onSave?.(props.label);
        props.onClick?.(event);
      }}
      {...others}
    >
      {props.label}
    </button>
  );
}
