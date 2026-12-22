import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export default function MinRoot(
  props: Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
    class?: string;
    style?: JSX.CSSProperties;
    onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
  },
) {
  const others = omit(props, "onChange");

  const [low] = createState(-50);
  const [level, setLevel] = createState(-20);

  return (
    <input
      type="range"
      aria-label="Min after, root"
      min={low()}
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
