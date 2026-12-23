import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function StepRoot(
  props: Omit<ComponentProps<"input">, "style"> & { style?: JSX.CSSProperties },
) {
  const [fine] = createSignal(0.5);
  const [level, setLevel] = createSignal(2.5);

  return (
    <input
      type="range"
      aria-label="Step after, root"
      step={fine()}
      ref={modelText(level, setLevel, { number: true })}
      {...props}
      value={props.value ?? untrack(level)}
    />
  );
}
