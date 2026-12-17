import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface BoundEarlyRootEvents {
  onHeard?: (line: string) => void;
}

export default function BoundEarlyRoot(
  props: BoundEarlyRootEvents &
    Omit<ComponentProps<"input">, "style" | "onChange"> & {
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["onHeard", "onChange"]);

  const [on, setOn] = createSignal(false);

  return (
    <input
      type="checkbox"
      aria-label="Field"
      checked={on()}
      onChange={(event) => {
        setOn(event.currentTarget.checked);
        try {
          props.onHeard?.(`own ${on()}`);
          if (on()) return;
          props.onHeard?.("off");
        } finally {
          props.onChange?.(event);
        }
      }}
      {...others}
    />
  );
}
