import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

interface LazyFaderProps {
  start: number;
}

export default function LazyFader(
  props: LazyFaderProps &
    Omit<ComponentProps<"input">, "start" | "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "start", "onChange");

  const [level, setLevel] = createState(untrack(() => props.start));

  return (
    <input
      type="range"
      value={untrack(level)}
      ref={[
        modelText(level, setLevel, { lazy: true, number: true }),
        (element) =>
          element.addEventListener("change", (event) =>
            props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
          ),
      ]}
      {...others}
    />
  );
}
