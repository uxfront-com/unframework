import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export default function SpreadRoot(
  props: Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
    class?: string;
    style?: JSX.CSSProperties;
    onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
  },
) {
  const others = omit(props, "onChange");

  const [bounds] = createState<{ max: number }>({ max: 200 });
  const [level, setLevel] = createState(150);

  return (
    <input
      type="range"
      aria-label="Spread after, root"
      max={bounds().max}
      value={untrack(level)}
      ref={[
        modelText(level, setLevel, { number: true }),
        (element) =>
          element.addEventListener("change", (event) =>
            props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
          ),
      ]}
      {...others}
    />
  );
}
