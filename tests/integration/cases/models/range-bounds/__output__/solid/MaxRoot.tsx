import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function MaxRoot(
  props: Omit<ComponentProps<"input">, "style"> & { style?: JSX.CSSProperties },
) {
  const [top] = createSignal(200);
  const [level, setLevel] = createSignal(150);

  return (
    <input
      type="range"
      aria-label="Max after, root"
      max={top()}
      ref={modelText(level, setLevel, { number: true })}
      {...props}
      value={props.value ?? untrack(level)}
    />
  );
}
