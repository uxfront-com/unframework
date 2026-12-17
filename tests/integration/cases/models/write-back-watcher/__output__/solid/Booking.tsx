import { modelText } from "./_unframework/modelText";
import { selectOptions } from "./_unframework/selectOptions";
import {
  type ComponentProps,
  type JSX,
  createReaction,
  createSignal,
  onCleanup,
  onMount,
  untrack,
} from "solid-js";
import { isServer } from "solid-js/web";

export default function Booking(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [note, setNote] = createSignal("");
  const [voucher, setVoucher] = createSignal("");
  const [comment, setComment] = createSignal("");
  const [code, setCode] = createSignal("");
  const [seat, setSeat] = createSignal("aisle");
  const [extras, setExtras] = createSignal<string[]>(["tea"]);
  const [floor, setFloor] = createSignal<number | string>("");
  const [tag, setTag] = createSignal("");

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
        value={voucher()}
        onInput={(event) => {
          setVoucher(event.currentTarget.value);
          refuseVoucher();
        }}
      />
      <textarea
        aria-label="Comment"
        value={isServer ? undefined : comment()}
        children={isServer ? comment() : undefined}
        onInput={(event) => setComment(event.currentTarget.value)}
        ref={textCaret}
      />
      <input
        type="text"
        aria-label="Code"
        value={untrack(code)}
        ref={modelText(code, setCode, { lazy: true })}
      />
      <select
        aria-label="Seat"
        onChange={(event) => setSeat(event.currentTarget.value)}
        ref={(select) => selectOptions(select, seat)}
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
        value={untrack(floor)}
        ref={modelText(floor, setFloor, { number: true })}
      />
      <input
        type="text"
        aria-label="Tag"
        value={untrack(tag)}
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
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(() => {
    try {
      for (const watcher of queuedWatchers) {
        queuedWatchers.delete(watcher);
        watcher();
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
  const track = createReaction(() => queueWatcher(run));
  let last = read();
  onMount(() =>
    onCleanup(() => {
      queuedWatchers.delete(run);
      for (const cleanup of cleanups.splice(0)) cleanup();
    }),
  );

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
