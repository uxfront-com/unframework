import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, isServer } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export interface OffsetModels {
  offset?: number | string;
  onOffsetChange?: (value: number | string) => void;
}

export default function Offset(
  props: OffsetModels &
    Omit<ComponentProps<"input">, "offset" | "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "offset", "onOffsetChange", "onChange");

  const [localOffset, setLocalOffset] = createState<number | string>(0);
  const offset = () => (props.offset === undefined ? localOffset() : props.offset);

  function setOffset(next: number | string) {
    setLocalOffset(next);
    props.onOffsetChange?.(next);
  }

  return (
    <input
      type="number"
      aria-label="Offset"
      {...(isServer ? { value: untrack(offset) } : {})}
      ref={[
        modelText(offset, setOffset, { number: true }),
        (element) =>
          element.addEventListener("change", (event) =>
            props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
          ),
      ]}
      {...others}
    />
  );
}
