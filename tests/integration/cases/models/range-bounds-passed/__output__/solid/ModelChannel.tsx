import { modelText } from "./_unframework/modelText";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

interface ModelChannelProps {
  name: string;
}

export interface ModelChannelModels {
  value?: number;
  onValueChange?: (value: number) => void;
}

export default function ModelChannel(
  props: ModelChannelProps &
    ModelChannelModels &
    Omit<ComponentProps<"input">, "name" | "value" | "style" | "ref"> & {
      style?: JSX.CSSProperties;
    } & Pick<ComponentProps<"label">, "ref">,
) {
  const [, rest] = splitProps(props, ["name", "value", "onValueChange", "ref"]);

  const [localValue, setLocalValue] = createSignal<number>(0);
  const value = () => (props.value === undefined ? localValue() : props.value);

  function setValue(next: number) {
    setLocalValue(next);
    props.onValueChange?.(next);
  }

  return (
    <label {...scopeAttributes(props)} ref={props.ref}>
      {props.name}{" "}
      <input
        type="range"
        ref={modelText(value, setValue, { number: true })}
        {...restAttributes(rest)}
        value={untrack(value)}
      />
    </label>
  );
}

/** What the consumer passes, but the scope attributes of the styled parents, which the root keeps. */
function restAttributes(rest: object): Record<string, unknown> {
  const attributes: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest)) {
    if (!name.startsWith("data-uf-")) attributes[name] = value;
  }
  return attributes;
}
