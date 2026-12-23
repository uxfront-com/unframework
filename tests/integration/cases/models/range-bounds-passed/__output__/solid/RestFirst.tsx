import { modelText } from "./_unframework/modelText";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

interface RestFirstProps {
  name: string;
  start: number;
}

export default function RestFirst(
  props: RestFirstProps &
    Omit<ComponentProps<"input">, "name" | "start" | "style" | "ref"> & {
      style?: JSX.CSSProperties;
    } & Pick<ComponentProps<"label">, "ref">,
) {
  const [, rest] = splitProps(props, ["name", "start", "ref"]);

  const [level, setLevel] = createSignal(untrack(() => props.start));

  return (
    <label {...scopeAttributes(props)} ref={props.ref}>
      {props.name}{" "}
      <input
        type="range"
        ref={modelText(level, setLevel, { number: true })}
        {...restAttributes(rest)}
        value={rest.value ?? untrack(level)}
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
