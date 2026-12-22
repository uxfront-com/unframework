import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function SpreadRoot(
  props: Omit<ComponentProps<"input">, "style"> & { style?: JSX.CSSProperties },
) {
  const [bounds] = createSignal<{ max: number }>({ max: 200 });
  const [level, setLevel] = createSignal(150);

  return (
    <input
      type="range"
      aria-label="Spread after, root"
      max={bounds().max}
      ref={modelText(level, setLevel, { number: true })}
      {...props}
      value={props.value ?? untrack(level)}
    />
  );
}
