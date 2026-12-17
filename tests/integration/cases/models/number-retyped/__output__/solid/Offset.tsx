import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

export interface OffsetModels {
  offset?: number | string;
  onOffsetChange?: (value: number | string) => void;
}

export default function Offset(
  props: OffsetModels &
    Omit<ComponentProps<"input">, "offset" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["offset", "onOffsetChange"]);

  const [localOffset, setLocalOffset] = createSignal<number | string>(0);
  const offset = () => (props.offset === undefined ? localOffset() : props.offset);

  function setOffset(next: number | string) {
    setLocalOffset(next);
    props.onOffsetChange?.(next);
  }

  return (
    <input
      type="number"
      aria-label="Offset"
      value={untrack(offset)}
      ref={modelText(offset, setOffset, { number: true })}
      {...others}
    />
  );
}
