import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface ChoiceEvents {
  onPick?: (value: string) => void;
}

export default function Choice(
  props: { value: string } & ChoiceEvents &
    Omit<ComponentProps<"input">, "value" | "style" | "onChange"> & {
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["value", "onPick", "onChange"]);

  return (
    <input
      type="radio"
      name="size"
      value={props.value}
      aria-label={props.value}
      onChange={(event) => {
        props.onPick?.(props.value);
        props.onChange?.(event);
      }}
      {...others}
    />
  );
}
