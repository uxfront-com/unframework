import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface BoundTextRootEvents {
  onHeard?: (line: string) => void;
}

export default function BoundTextRoot(
  props: BoundTextRootEvents &
    Omit<ComponentProps<"input">, "style" | "onInput"> & {
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["onHeard", "onInput"]);

  const [text, setText] = createSignal("");

  return (
    <input
      aria-label="Field"
      value={text()}
      onInput={(event) => {
        setText(event.currentTarget.value);
        props.onHeard?.(`own ${text()}`);
        props.onInput?.(event);
      }}
      {...others}
    />
  );
}
