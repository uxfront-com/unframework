import type { ComponentProps, JSX } from "@solidjs/web";
import { createRenderEffect, createSignal, getObserver, omit, onCleanup, untrack } from "solid-js";

export interface BoundListenersEvents {
  onHeard?: (line: string) => void;
}

const YEARLY = "yearly";

export default function BoundListeners(
  props: BoundListenersEvents &
    Omit<ComponentProps<"form">, "class" | "style"> & { class?: string; style?: JSX.CSSProperties },
) {
  const others = omit(props, "onHeard");

  let field: HTMLInputElement | null = null;
  const [city, setCity] = createState("");
  const [street, setStreet] = createState("");
  const [amount, setAmount] = createState(1);
  const [drinks, setDrinks] = createState<string[]>([]);
  const [sizes, setSizes] = createState<string[]>([]);
  const [agreed, setAgreed] = createState(false);
  const [plan, setPlan] = createState("monthly");

  return (
    <form {...others}>
      <input
        aria-label="City"
        value={/* @static */ untrack(city)}
        ref={[
          modelText(city, setCity, { lazy: true }),
          (element) => element.addEventListener("change", () => props.onHeard?.(`city ${city()}`)),
        ]}
      />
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
          modelText(street, setStreet, { lazy: true }),
          (element) =>
            element.addEventListener("change", () =>
              props.onHeard?.(`street ${street()} ${field?.value}`),
            ),
        ]}
        aria-label="Street"
        value={/* @static */ untrack(street)}
      />
      <input
        aria-label="Amount"
        value={/* @static */ untrack(amount)}
        ref={[
          modelText(amount, setAmount, { number: true }),
          (element) =>
            element.addEventListener("change", (event) => {
              const input = event.currentTarget as HTMLInputElement;
              props.onHeard?.(`amount ${amount()} ${input.value}`);
            }),
        ]}
      />
      <input
        type="checkbox"
        aria-label="Tea"
        value="tea"
        checked={drinks().includes("tea")}
        onChange={(event_2) => {
          setDrinks(toggle_1(drinks(), "tea", event_2.currentTarget.checked));
          const event = "drinks";
          const toggle = drinks().join("+");
          props.onHeard?.(`${event} ${toggle}`);
        }}
      />
      <select
        multiple
        aria-label="Sizes"
        onChange={(event) => {
          setSizes(selectedValues(event.currentTarget));
          props.onHeard?.(`sizes ${sizes().join("+")}`);
        }}
      >
        <option value="s" selected={sizes().includes("s")}>
          Small
        </option>
        <option value="l" selected={sizes().includes("l")}>
          Large
        </option>
      </select>
      <input
        type="checkbox"
        aria-label="Agree"
        checked={agreed()}
        onChange={(event) => {
          setAgreed(event.currentTarget.checked);
          props.onHeard?.(`agreed ${agreed()}`);
        }}
        ref={(element) =>
          element.addEventListener("change", () => props.onHeard?.(`capture ${agreed()}`), {
            capture: true,
          })
        }
      />
      <input
        type="radio"
        aria-label="Yearly"
        value={YEARLY}
        checked={plan() === YEARLY}
        onChange={() => {
          setPlan(YEARLY);
          (() => {
            const YEARLY = "shadowed";
            props.onHeard?.(`plan ${plan()} ${YEARLY}`);
          })();
        }}
      />
    </form>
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

/** The values with `value` added when `checked`, and removed otherwise. */
function toggle_1<T>(values: readonly T[], value: T, checked: boolean): T[] {
  return checked ? [...values, value] : values.filter((each) => each !== value);
}

/** The values of a `<select multiple>`'s selected options, in their order. */
function selectedValues(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions, (option) => option.value);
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
