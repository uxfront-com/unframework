import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface PledgeEvents {
  onHeard?: (line: string) => void;
}

export default function Pledge(
  props: PledgeEvents &
    Omit<ComponentProps<"input">, "style" | "onChange"> & {
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["onHeard", "onChange"]);

  const [pledged, setPledged] = createSignal(false);

  return (
    <input
      type="checkbox"
      aria-label="Pledge"
      checked={pledged()}
      onChange={(event) => {
        setPledged(event.currentTarget.checked);
        props.onHeard?.(`own ${pledged()}`);
        props.onChange?.(event);
      }}
      {...others}
    />
  );
}
