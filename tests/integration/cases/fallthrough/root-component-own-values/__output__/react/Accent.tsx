import Base from "./Base";
import type { Tone } from "./tone";
import { type ComponentPropsWithRef, useState } from "react";

export interface AccentEvents {
  onPressed?: () => void;
}

export type AccentAttributes = Omit<
  ComponentPropsWithRef<typeof Base>,
  "text" | "onPressed" | "children"
>;

export default function Accent({
  text,
  onPressed,
  className,
  style,
  onClick,
  ...attributes
}: { text: string } & AccentEvents & AccentAttributes) {
  const [mood] = useState<Tone>("loud");

  return (
    <Base
      text={text}
      tone={mood}
      onClick={(count) => {
        onPressed?.();
        onClick?.(count);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
