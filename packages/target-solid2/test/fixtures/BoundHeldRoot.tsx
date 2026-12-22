import { type ComponentProps, type JSX, isServer } from "@solidjs/web";
import {
  createRenderEffect,
  createSignal,
  getObserver,
  omit,
  onCleanup,
  onSettled,
  untrack,
} from "solid-js";

export default function BoundHeldRoot(
  props: Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
    class?: string;
    style?: JSX.CSSProperties;
    onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
  },
) {
  const others = omit(props, "onChange");

  const [text, setText] = createState("");
  let field: HTMLInputElement | null = null;

  onSettled(() => {
    field?.focus();
  });

  return (
    <input
      ref={[
        clearedRef(
          (element) => {
            field = element;
          },
          () => {
            field = null;
          },
        ),
        modelText(text, setText, { lazy: true }),
        (element) =>
          element.addEventListener("change", (event) =>
            props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
          ),
      ]}
      aria-label="Field"
      {...(isServer ? { value: untrack(text) } : {})}
      title={text()}
      {...others}
    />
  );
}

/** Binds a text field to a signal as Vue's `vModelText` does: see its modifiers. */
function modelText<T extends string | number | null | undefined>(
  value: () => T | undefined,
  setValue: (value: T) => void,
  modifiers: { trim?: boolean; lazy?: boolean; number?: boolean },
): (field: HTMLInputElement | HTMLTextAreaElement) => void {
  const cast = (text: string): string | number => {
    const number = Number.parseFloat(text);
    return Number.isNaN(number) ? text : number;
  };
  let bound: HTMLInputElement | HTMLTextAreaElement | undefined;
  // Created here, as the `ref` is evaluated: Solid 2 creates no computation in a `ref` callback.
  createRenderEffect(
    () => value() ?? "",
    (next) => {
      const field = bound;
      if (!field) return;
      const shown = modifiers.number && !/^0\d/.test(field.value) ? cast(field.value) : field.value;
      if (shown === next) return;
      const typing = document.activeElement === field && field.type !== "range";
      if (typing && modifiers.trim && field.value.trim() === next) return;
      field.value = String(next);
    },
  );
  return (field) => {
    bound = field;
    if (!field.isConnected) field.value = String(value() ?? "");
    field.addEventListener(modifiers.lazy ? "change" : "input", () => {
      const text = modifiers.trim ? field.value.trim() : field.value;
      setValue((modifiers.number ? cast(text) : text) as T);
    });
    if (modifiers.trim || modifiers.number) {
      field.addEventListener("change", () => {
        const text = modifiers.trim ? field.value.trim() : field.value;
        field.value = String(modifiers.number ? cast(text) : text);
      });
    }
  };
}

/** A `ref` that calls `callback` with its element, and `clear` once the element is removed. */
function clearedRef<T>(callback: (element: T) => void, clear: () => void): (element: T) => void {
  onCleanup(clear);
  return callback;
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
