import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface PairRootEvents {
  onHeard?: (line: string) => void;
}

export default function PairRoot(
  props: PairRootEvents & Omit<ComponentProps<"input">, "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["onHeard"]);

  return (
    <input
      type="checkbox"
      aria-label="Field"
      ref={(element) => {
        element.addEventListener("change", () => props.onHeard?.("own"));
        element.addEventListener("change", () => props.onHeard?.("once"), { once: true });
      }}
      {...others}
    />
  );
}
