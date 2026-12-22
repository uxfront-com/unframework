import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

interface LazyFaderProps {
  start: number;
}

export default function LazyFader(
  props: LazyFaderProps &
    Omit<ComponentProps<"input">, "start" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["start"]);

  const [level, setLevel] = createSignal(untrack(() => props.start));

  return (
    <input
      type="range"
      ref={modelText(level, setLevel, { lazy: true, number: true })}
      {...others}
      value={others.value ?? untrack(level)}
    />
  );
}
