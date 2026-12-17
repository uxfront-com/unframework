import { modelText } from "./_unframework/modelText";
import { selectOptions } from "./_unframework/selectOptions";
import type { ComponentProps, JSX } from "@solidjs/web";
import {
  createReaction,
  createRoot,
  createSignal,
  flush,
  getObserver,
  onSettled,
  runWithOwner,
  untrack,
} from "solid-js";

export default function Booking(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [note, setNote] = createState("");
  const [voucher, setVoucher] = createState("");
  const [comment, setComment] = createState("");
  const [code, setCode] = createState("");
  const [seat, setSeat] = createState("aisle");
  const [extras, setExtras] = createState<string[]>(["tea"]);
  const [floor, setFloor] = createState<number | string>("");
  const [tag, setTag] = createState("");

  createWatcher(note, () => {
    setNote("");
  });

  createWatcher(comment, () => {
    setComment("");
  });

  createWatcher(code, () => {
    setCode("");
  });

  createWatcher(seat, () => {
    setSeat("aisle");
  });

  createWatcher(extras, () => {
    if (extras().length !== 1) {
      setExtras(["tea"]);
    }
  });

  createWatcher(floor, () => {
    if (Number(floor()) > 10) {
      setFloor(10);
    }
  });

  createWatcher(tag, () => {
    if (tag() === "none") {
      setTag("");
    }
  });

  async function refuseVoucher() {
    await Promise.resolve();
    setVoucher("");
  }

  return (
    <section aria-label="Booking" {...props}>
      <input
        type="text"
        aria-label="Note"
        value={note()}
        onInput={(event) => setNote(event.currentTarget.value)}
      />
      <input
        type="text"
        aria-label="Voucher"
        value={/* @static */ untrack(voucher)}
        ref={modelText(voucher, setVoucher, {})}
        onInput={refuseVoucher}
      />
      <textarea
        aria-label="Comment"
        value={comment()}
        onInput={(event) => setComment(event.currentTarget.value)}
        ref={textCaret}
      />
      <input
        type="text"
        aria-label="Code"
        value={/* @static */ untrack(code)}
        ref={modelText(code, setCode, { lazy: true })}
      />
      <select
        aria-label="Seat"
        onChange={(event) => setSeat(event.currentTarget.value)}
        ref={selectOptions(seat)}
      >
        <option value="aisle" selected={seat() === "aisle"}>
          Aisle
        </option>
        <option value="window" selected={seat() === "window"}>
          Window
        </option>
      </select>
      <input
        type="checkbox"
        value="tea"
        aria-label="Tea"
        checked={extras().includes("tea")}
        onChange={(event) => setExtras(toggle(extras(), "tea", event.currentTarget.checked))}
      />
      <input
        type="checkbox"
        value="cake"
        aria-label="Cake"
        checked={extras().includes("cake")}
        onChange={(event) => setExtras(toggle(extras(), "cake", event.currentTarget.checked))}
      />
      <input
        type="number"
        aria-label="Floor"
        value={/* @static */ untrack(floor)}
        ref={modelText(floor, setFloor, { number: true })}
      />
      <input
        type="text"
        aria-label="Tag"
        value={/* @static */ untrack(tag)}
        ref={modelText(tag, setTag, { trim: true })}
      />
      <output>
        [{note()}] [{voucher()}] [{comment()}] [{code()}] [{seat()}] [{extras().join()}]
      </output>
    </section>
  );
}

/** The values with `value` added when `checked`, and removed otherwise. */
function toggle<T>(values: readonly T[], value: T, checked: boolean): T[] {
  return checked ? [...values, value] : values.filter((each) => each !== value);
}

/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function textCaret(field: HTMLTextAreaElement) {
  const text = field.value;
  field.value = "";
  field.value = text;
}

/** The watchers whose sources have changed since the last flush, in the order they changed. */
const queuedWatchers = new Set<() => void>();
let flushQueued = false;

/**
 * Vue's scheduler: queues a watcher whose sources have changed and, once the synchronous code that
 * changed them has finished, runs each queued watcher once, until none is queued: a Set's iteration
 * visits what a watcher's writes queue while it runs.
 */
function queueWatcher(run: () => void): void {
  queuedWatchers.add(run);
  requestWatcherFlush();
}

/** Queues the flush of the watchers, once, in a microtask. */
function requestWatcherFlush(): void {
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(() => {
    try {
      flush();
      for (const watcher of queuedWatchers) {
        queuedWatchers.delete(watcher);
        watcher();
        flush();
      }
    } finally {
      flushQueued = false;
    }
  });
}

/**
 * Vue's `watch`: once the value `source` reads has changed (by `Object.is`), calls `callback` back
 * when the code that changed it has finished, before the DOM updates, with the value at its last
 * callback and a cleanup registrar, whose cleanups run before the next callback and when the
 * component is removed.
 */
function createWatcher<T>(
  source: () => T,
  callback: (value: T, previous: T, onCleanup: (cleanup: () => void) => void) => unknown,
): void {
  const cleanups: (() => void)[] = [];
  const [track, dispose] = runWithOwner(null, () =>
    createRoot((stop) => [createReaction(() => queueWatcher(run)), stop] as const),
  );
  let last = read();
  onSettled(() => () => {
    queuedWatchers.delete(run);
    for (const cleanup of cleanups.splice(0)) cleanup();
    dispose();
  });

  function read(): T {
    let value!: T;
    track(() => {
      value = source();
    });
    return value;
  }

  function run(): void {
    const value = read();
    if (Object.is(value, last)) return;
    const previous = last;
    last = value;
    for (const cleanup of cleanups.splice(0)) cleanup();
    callback(value, previous, (cleanup) => cleanups.push(cleanup));
  }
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
    requestWatcherFlush();
  }
  return [read, write];
}
