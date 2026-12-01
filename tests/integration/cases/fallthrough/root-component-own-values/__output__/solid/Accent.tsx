import Base from "./Base";
import type { Tone } from "./tone";
import { type ComponentProps, createSignal, splitProps } from "solid-js";

export interface AccentEvents {
  onPressed?: () => void;
}

export default function Accent(
  props: { text: string } & AccentEvents & Omit<ComponentProps<typeof Base>, "text" | "onPressed">,
) {
  const [, others] = splitProps(props, ["text", "onPressed", "tone", "onClick"]);

  const [mood] = createSignal<Tone>("loud");

  return (
    <Base
      text={props.text}
      tone={"tone" in props ? props.tone : mood()}
      onClick={(count) => {
        props.onPressed?.();
        props.onClick?.(count);
      }}
      {...others}
    />
  );
}
