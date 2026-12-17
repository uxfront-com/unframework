import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface BoundPairRootEvents {
  onHeard?: (line: string) => void;
}

export default function BoundPairRoot(
  props: BoundPairRootEvents &
    Omit<ComponentProps<"input">, "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["onHeard"]);

  const [on, setOn] = createSignal(false);

  return (
    <input
      type="checkbox"
      aria-label="Field"
      checked={on()}
      ref={(element) => {
        element.addEventListener("change", () => setOn(element.checked));
        element.addEventListener("change", () => props.onHeard?.(`own ${on()}`));
        element.addEventListener("change", () => props.onHeard?.(`once ${on()}`), { once: true });
      }}
      {...others}
    />
  );
}
