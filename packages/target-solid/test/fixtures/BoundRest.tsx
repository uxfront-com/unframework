import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface BoundRestEvents {
  onHeard?: (line: string) => void;
}

export default function BoundRest(
  props: { label: string } & BoundRestEvents &
    Omit<ComponentProps<"input">, "label" | "style" | "onChange" | "ref"> & {
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    } & Pick<ComponentProps<"label">, "ref">,
) {
  const [, rest] = splitProps(props, ["label", "onHeard", "ref", "onChange"]);

  const [on, setOn] = createSignal(false);

  return (
    <label {...scopeAttributes(props)} ref={props.ref}>
      <input
        type="checkbox"
        checked={on()}
        onChange={(event) => {
          setOn(event.currentTarget.checked);
          props.onHeard?.(`own ${on()}`);
          props.onChange?.(event);
        }}
        {...restAttributes(rest)}
      />
      {props.label}
    </label>
  );
}

/** The scope attributes of the styled parents that render this component, for its root. */
function scopeAttributes(props: object): Record<string, ""> {
  const scope: Record<string, ""> = {};
  for (const name of Object.keys(props)) if (name.startsWith("data-uf-")) scope[name] = "";
  return scope;
}

/** What the consumer passes, but the scope attributes of the styled parents, which the root keeps. */
function restAttributes(rest: object): Record<string, unknown> {
  const attributes: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest)) {
    if (!name.startsWith("data-uf-")) attributes[name] = value;
  }
  return attributes;
}
