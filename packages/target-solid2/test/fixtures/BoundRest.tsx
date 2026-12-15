import type { ComponentProps, JSX } from "@solidjs/web";
import { createSignal, getObserver, omit } from "solid-js";

export interface BoundRestEvents {
  onHeard?: (line: string) => void;
}

export default function BoundRest(
  props: { label: string } & BoundRestEvents &
    Omit<ComponentProps<"input">, "label" | "class" | "style" | "onChange" | "ref"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    } & Pick<ComponentProps<"label">, "ref">,
) {
  const rest = omit(omit(props, "label", "onHeard", "ref", "onChange"), (name) =>
    String(name).startsWith("data-uf-"),
  );

  const [on, setOn] = createState(false);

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
        {...rest}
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

/**
 * Vue's `ref`: a signal whose read returns the value last written, as Vue's does, and tracks the
 * signal where something observes it. Solid applies a write when it flushes.
 */
function createState<T>(): [() => T | undefined, (value: T | undefined) => void];
function createState<T>(initial: T): [() => T, (value: T) => void];
function createState<T>(initial?: T): [() => T | undefined, (value: T | undefined) => void] {
  let current = initial;
  // A version, never the value: `createSignal` would take a function for a computation.
  const [tracked, notify] = createSignal(0, { ownedWrite: true });
  function read(): T | undefined {
    if (getObserver()) tracked();
    return current;
  }
  function write(value: T | undefined): void {
    if (Object.is(value, current)) return;
    current = value;
    notify((version) => version + 1);
  }
  return [read, write];
}
