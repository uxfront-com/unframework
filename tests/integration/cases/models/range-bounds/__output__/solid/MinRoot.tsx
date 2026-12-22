import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function MinRoot(
  props: Omit<ComponentProps<"input">, "style"> & { style?: JSX.CSSProperties },
) {
  const [low] = createSignal(-50);
  const [level, setLevel] = createSignal(-20);

  return (
    <input
      type="range"
      aria-label="Min after, root"
      min={low()}
      value={untrack(level)}
      ref={modelText(level, setLevel, { number: true })}
      {...props}
    />
  );
}
