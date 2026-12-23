import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

interface FaderProps {
  start: number;
}

export default function Fader(
  props: FaderProps &
    Omit<ComponentProps<"input">, "start" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["start"]);

  const [level, setLevel] = createSignal(untrack(() => props.start));

  return (
    <input
      type="range"
      ref={modelText(level, setLevel, { number: true })}
      {...others}
      value={others.value ?? untrack(level)}
    />
  );
}
