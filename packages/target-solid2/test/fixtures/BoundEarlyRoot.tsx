import type { ComponentProps, JSX } from "@solidjs/web";
import { createSignal, getObserver, omit } from "solid-js";

export interface BoundEarlyRootEvents {
  onHeard?: (line: string) => void;
}

export default function BoundEarlyRoot(
  props: BoundEarlyRootEvents &
    Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "onHeard", "onChange");

  const [on, setOn] = createState(false);

  return (
    <input
      type="checkbox"
      aria-label="Field"
      checked={on()}
      onChange={(event) => {
        setOn(event.currentTarget.checked);
        try {
          props.onHeard?.(`own ${on()}`);
          if (on()) return;
          props.onHeard?.("off");
        } finally {
          props.onChange?.(event);
        }
      }}
      {...others}
    />
  );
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
