import Base from "./Base";
import { createState } from "./_unframework/createState";
import type { Tone } from "./tone";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export interface AccentEvents {
  onPressed?: () => void;
}

export default function Accent(
  props: { text: string } & AccentEvents & Omit<ComponentProps<typeof Base>, "text" | "onPressed">,
) {
  const others = omit(props, "text", "onPressed", "onClick");

  const [mood] = createState<Tone>("loud");

  return (
    <Base
      text={props.text}
      tone={mood()}
      onClick={(count) => {
        props.onPressed?.();
        props.onClick?.(count);
      }}
      {...others}
    />
  );
}
