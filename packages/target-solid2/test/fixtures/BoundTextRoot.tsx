import type { ComponentProps, JSX } from "@solidjs/web";
import { createSignal, getObserver, omit } from "solid-js";

export interface BoundTextRootEvents {
  onHeard?: (line: string) => void;
}

export default function BoundTextRoot(
  props: BoundTextRootEvents &
    Omit<ComponentProps<"input">, "class" | "style" | "onInput"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const others = omit(props, "onHeard", "onInput");

  const [text, setText] = createState("");

  return (
    <input
      aria-label="Field"
      value={text()}
      onInput={(event) => {
        setText(event.currentTarget.value);
        props.onHeard?.(`own ${text()}`);
        props.onInput?.(event);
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
