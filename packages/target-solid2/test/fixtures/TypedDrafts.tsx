import type { ComponentProps, JSX } from "@solidjs/web";
import { createRenderEffect, createSignal, getObserver, untrack } from "solid-js";

export default function TypedDrafts(
  props: Omit<ComponentProps<"form">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [keys, setKeys] = createState(0);
  const [due, setDue] = createState("");
  const [site, setSite] = createState("");
  const [start, setStart] = createState("");
  const [month, setMonth] = createState("");
  const [week, setWeek] = createState("");
  const [slot, setSlot] = createState("");
  const [email, setEmail] = createState("");
  const [balance, setBalance] = createState<number | string>("");
  const [tag, setTag] = createState("");
  const [note, setNote] = createState<string | null>(null);

  function count() {
    setKeys(keys() + 1);
  }

  return (
    <form {...props}>
      <input
        aria-label="Due"
        type="date"
        value={/* @static */ untrack(due)}
        ref={modelText(due, setDue, {})}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Site"
        type="url"
        value={/* @static */ untrack(site)}
        ref={modelText(site, setSite, {})}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Start"
        type="time"
        value={/* @static */ untrack(start)}
        ref={modelText(start, setStart, {})}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Month"
        type="month"
        value={/* @static */ untrack(month)}
        ref={modelText(month, setMonth, {})}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Week"
        type="week"
        value={/* @static */ untrack(week)}
        ref={modelText(week, setWeek, {})}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Slot"
        type="datetime-local"
        value={/* @static */ untrack(slot)}
        ref={modelText(slot, setSlot, {})}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Email"
        type="email"
        value={/* @static */ untrack(email)}
        ref={modelText(email, setEmail, {})}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Balance"
        type="number"
        value={/* @static */ untrack(balance)}
        ref={modelText(balance, setBalance, { number: true })}
        data-keys={keys()}
        onKeyUp={count}
      />
      <input
        aria-label="Tag"
        value={/* @static */ untrack(tag)}
        ref={modelText(tag, setTag, {})}
        onInput={() => {
          setTag("");
        }}
      />
      <textarea
        aria-label="Note"
        value={/* @static */ untrack(note) ?? ""}
        ref={[modelText(note, setNote, {}), textCaret]}
        onInput={() => {
          setNote(null);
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

/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function textCaret(field: HTMLTextAreaElement) {
  const text = field.value;
  field.value = "";
  field.value = text;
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
