import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface PairRootEvents {
  onHeard?: (line: string) => void;
}

export default function PairRoot(
  props: PairRootEvents &
    Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "onHeard", "onChange");

  return (
    <input
      type="checkbox"
      aria-label="Field"
      ref={(element) => {
        element.addEventListener("change", () => props.onHeard?.("own"));
        element.addEventListener("change", () => props.onHeard?.("once"), { once: true });
        element.addEventListener("change", (event) =>
          props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
        );
      }}
      {...others}
    />
  );
}
