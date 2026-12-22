import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export default function LazyRoot(
  props: Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
    class?: string;
    style?: JSX.CSSProperties;
    onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
  },
) {
  const others = omit(props, "onChange");

  const [top] = createState(200);
  const [level, setLevel] = createState(150);

  return (
    <input
      type="range"
      aria-label="Lazy after, root"
      max={top()}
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
