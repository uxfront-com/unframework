import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export default function StepRoot(
  props: Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
    class?: string;
    style?: JSX.CSSProperties;
    onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
  },
) {
  const others = omit(props, "onChange");

  const [fine] = createState(0.5);
  const [level, setLevel] = createState(2.5);

  return (
    <input
      type="range"
      aria-label="Step after, root"
      step={fine()}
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
