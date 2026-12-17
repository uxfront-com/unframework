// The helpers of React's emulated capabilities (P7, ADR-0033), each named in its capability cell.
// Each printer takes the names it calls, so `./shared.ts` prints a helper's module with React's
// own names (ADR-0121), and a context without `helper` gets it after the component, under names
// the output file claims.

/**
 * `event-semantics`: a native listener, where React's synthetic event would not keep the DOM's
 * semantics (ADR-0047). A ref callback calls it with its element and returns what it gives back,
 * which React runs when the element goes (React 19's ref cleanups). Its events are an element's
 * (`HTMLElementEventMap`: lib.dom's global handlers and `ElementEventMap`'s fullscreen events),
 * the map every element of the vocabulary dispatches with.
 */
export function listenHelper(name: string): string {
	return `/**
 * Listens to a DOM event natively, where React's synthetic event would not keep the DOM's
 * semantics, and gives back what stops it: the cleanup a ref callback returns.
 */
function ${name}<K extends keyof HTMLElementEventMap>(
  element: EventTarget | null,
  type: K,
  listener: (event: HTMLElementEventMap[K]) => void,
  options?: AddEventListenerOptions,
): () => void {
  element?.addEventListener(type, listener as EventListener, options);
  return () => element?.removeEventListener(type, listener as EventListener, options);
}`;
}

/**
 * `event-semantics`: which `change` events an element with a bubble `change` listener hears in
 * React's own dispatch (ADR-0154). A `<select>`'s `v-model` writes in its `onChange`, which React
 * runs from its root, after every native listener: so an element around one hears it in an
 * `onChange` of its own, and hears every other control natively. React also sends an event through
 * a portal to what renders it, where the DOM doesn't: `contains` leaves that one out.
 */
export function fromSelectHelper(name: string, SyntheticEvent: string): string {
	return `/**
 * Whether an event comes from a \`<select>\` in the element that listens. React runs the select's own
 * \`onChange\` after every native listener, so the element hears this one in its \`onChange\`.
 */
function ${name}(event: Event | ${SyntheticEvent}): boolean {
  const target = event.target as Element;
  return target.localName === "select" && (event.currentTarget as Element).contains(target);
}`;
}

/**
 * `event-once`: the guard of a listener that runs once (`onClickOnce`). It remembers each
 * element it ran for, as a native listener added with `{ once: true }` is removed from its own
 * element only: in a list, every row's runs once.
 */
export function onceHelper(name: string, useRef: string): string {
	return `/** The guard of a listener that runs once per element, as \`{ once: true }\` makes it. */
function ${name}(): (event: { currentTarget: EventTarget | null }) => boolean {
  const fired = ${useRef}(new WeakSet<EventTarget>());
  return (event) => {
    const target = event.currentTarget;
    if (!target || fired.current.has(target)) return false;
    fired.current.add(target);
    return true;
  };
}`;
}

/**
 * `next-tick`: Vue's `nextTick` for one component (ADR-0048). Vue resolves it after its whole
 * flush, in the microtask after the writes: they rendered, the watchers ran, and what they wrote
 * rendered too. The helper asks for a render of its own at the priority of the code that calls
 * it, so React renders it with the writes before it: within the task where they come from a
 * discrete event (a click, a key), which React renders at the microtask checkpoint with its
 * effects. It resolves a request once every effect of a commit that rendered it has run, unless
 * `settled` says the component's effects wrote state React has yet to render (a watcher's write
 * renders in a later task): then it asks for a render of its own, whose commit looks again, as
 * writes that end where they were make React commit nothing. A request made while effects run is never
 * resolved by the commit whose effects are running. The component unmounting resolves every
 * request, as Vue's flush that unmounts it does, unless StrictMode mounts it again at once.
 */
export function nextTickHelper(name: string, hooks: NextTickHooks): string {
	return `/**
 * Vue's \`nextTick\` for one component: the promise resolves once React has rendered the writes
 * made before it and run their effects, and \`settled\` says nothing they wrote waits to render;
 * in the task of a click or a key that wrote, as on Vue. It resolves when the component unmounts
 * too.
 */
function ${name}(settled: () => boolean = () => true): () => Promise<void> {
  const pending = ${hooks.useRef}<{ ticket: number; resolve: () => void }[]>([]);
  const tickets = ${hooks.useRef}(0);
  const mounted = ${hooks.useRef}(false);
  const [rendered, render] = ${hooks.useReducer}(
    (last: number, ticket: number) => Math.max(last, ticket),
    0,
  );
  ${hooks.useEffect}(() => {
    if (!pending.current.length) return;
    // Once every effect of the commit has run.
    queueMicrotask(() => {
      if (!settled()) {
        // What the component's effects wrote has yet to render, and may end where it was, when
        // React commits nothing: a render of its own makes the next look certain.
        tickets.current += 1;
        render(tickets.current);
        return;
      }
      const due = pending.current.filter(({ ticket }) => ticket <= rendered);
      pending.current = pending.current.filter(({ ticket }) => ticket > rendered);
      for (const { resolve } of due) resolve();
    });
  });
  ${hooks.useEffect}(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      queueMicrotask(() => {
        if (mounted.current) return;
        const due = pending.current;
        pending.current = [];
        for (const { resolve } of due) resolve();
      });
    };
  }, []);
  return () =>
    new Promise<void>((resolve) => {
      tickets.current += 1;
      const ticket = tickets.current;
      pending.current.push({ ticket, resolve });
      render(ticket);
    });
}`;
}

/** The local names of the React hooks the `nextTick` helper calls. */
export interface NextTickHooks {
	useRef: string;
	useReducer: string;
	useEffect: string;
}

/**
 * `fallthrough`: what a consumer passes a component whose props' rest an element other than its
 * root spreads (ADR-0118), without the styled parents' scope attributes, which the root keeps
 * (ADR-0063).
 */
export function restAttributesHelper(name: string): string {
	return `/** What the consumer passes, but the scope attributes of its styled parents, which the root keeps. */
function ${name}<T extends object>(props: T): T {
  const rest = { ...props };
  for (const key of Object.keys(rest)) {
    if (key.startsWith("data-uf-")) Reflect.deleteProperty(rest, key);
  }
  return rest;
}`;
}

/**
 * `child-root-scope`: the scope attributes a component's styled parents pass it (ADR-0063),
 * which its root carries. Their names are the parents' ids, which the component cannot know, so
 * it picks the props' `data-uf-*` keys by name, each with the empty value the parent passes,
 * where its root does not spread the props' rest (ADR-0118).
 */
export function scopeAttributesHelper(name: string): string {
	return `/** The scope attributes of the styled parents that render this component, for its root. */
function ${name}(props: object): Record<string, ""> {
  const scope: Record<string, ""> = {};
  for (const key of Object.keys(props)) {
    if (key.startsWith("data-uf-")) scope[key] = "";
  }
  return scope;
}`;
}

/**
 * `reactive-context`: a provided ref (ADR-0054). Consumers read a ref's `value`, so the provider
 * passes the state behind a `value` getter, a new object each time the state changes: the
 * context's consumers render again with it. The getter reads the rendered state, never the
 * mirror: React Compiler and `react/refs` reject a ref read during render (L3, L5).
 */
export function refObjectHelper(name: string): string {
	return `/** A provided ref as its consumers read it: a \`value\` getter over the state. */
function ${name}<T>(value: T): { readonly value: T } {
  return {
    get value() {
      return value;
    },
  };
}`;
}

/**
 * `model-array`: a checkbox's `v-model` of an array (ADR-0054), as Vue's `vModelCheckbox`
 * writes it: checked adds the box's value where it is missing, unchecked removes it, each time
 * into a new array.
 */
export function toggleHelper(name: string): string {
	return `/** The array with \`value\` added when \`checked\`, and without it otherwise. */
function ${name}<T>(values: T[], value: T, checked: boolean): T[] {
  const index = values.indexOf(value);
  if (checked && index === -1) return [...values, value];
  if (!checked && index !== -1) return values.filter((_, at) => at !== index);
  return values;
}`;
}

/** The local names of the React hook and type the `modelDraft` helper uses. */
export interface ModelDraftNames {
	useState: string;
	SyntheticEvent: string;
}

/** The local names the `modelText` helper uses: `modelDraft`'s, and its cast's. */
export interface ModelTextNames extends ModelDraftNames {
	looseToNumber: string;
}

/**
 * `model-modifiers`: a text field's `v-model` with its modifiers, and a number or a range input's
 * (ADR-0054), as Vue's `vModelText` binds them. The field shows what the person typed, which
 * `trim` and `number` change before they write it, so the hook keeps the field's text as state of
 * its own and gives back the props of a controlled field (React keeps its `value` attribute in
 * step, ADR-0058). It writes on every edit, trims the text as the field loses focus too, and shows
 * a new state unless the focused field already means it. Code that runs after the write may write
 * the model back to the value the last render had, and no render brings the hook a new value then.
 * So for a state the component owns, the hook counts its own write as the value it last showed, and
 * the next render differs (ADR-0154). A parent may apply a `defineModel`'s change late, which looks
 * the same, so there `onInput` gives back what shows the model after the field's own listeners
 * (ADR-0150).
 */
export function modelTextHelper(name: string, names: ModelTextNames): string {
	return `/**
 * Binds a text field to state as Vue's \`v-model\` does with its modifiers: it writes on each edit,
 * trimmed and cast to a number as asked, and shows a new state unless the focused field already
 * means it. \`owned\` says the state is the component's own, so a write that another undoes in the
 * same event shows too. Gives back the field's props, whose \`onInput\` returns a function that
 * shows the state a listener left.
 */
function ${name}<T>(
  value: T,
  write: (value: T) => void,
  options: { trim?: boolean; number?: boolean; owned?: boolean } = {},
): {
  value: string;
  onInput: (
    event: ${names.SyntheticEvent}<HTMLInputElement | HTMLTextAreaElement>,
  ) => (value: T) => void;
  onFocus: () => void;
  onBlur: () => void;
} {
  const [text, setText] = ${names.useState}(() => String(value ?? ""));
  const [shown, setShown] = ${names.useState}(value);
  const [focused, setFocused] = ${names.useState}(false);
  const read = (typed: string): T => {
    const trimmed = options.trim ? typed.trim() : typed;
    return (options.number ? ${names.looseToNumber}(trimmed) : trimmed) as T;
  };
  const show = (next: T, typed: string, editing: boolean) => {
    const current =
      options.number && !/^0\\d/.test(typed) ? ${names.looseToNumber}(typed) : typed;
    // The focused field keeps what the person typed where it already means the state.
    const kept =
      current === (next ?? "") || (editing && options.trim && typed.trim() === (next ?? ""));
    if (!kept) setText(String(next ?? ""));
  };
  if (!Object.is(shown, value)) {
    setShown(value);
    show(value, text, focused);
  }
  return {
    value: text,
    onInput: (event: ${names.SyntheticEvent}<HTMLInputElement | HTMLTextAreaElement>) => {
      const typed = event.currentTarget.value;
      const next = read(typed);
      setText(typed);
      if (options.owned) setShown(next);
      write(next);
      return (left: T) => show(left, typed, focused);
    },
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false);
      // The native \`change\` of a text field, where Vue trims its text: it fires as the field loses
      // focus.
      if (options.trim) setText(text.trim());
    },
  };
}`;
}

/** The cast of a number field's text, which `modelText` and a lazy field's write call. */
export function looseToNumberHelper(name: string): string {
	return `/** Vue's \`looseToNumber\`: the number a text starts with, or the text where it starts with none. */
function ${name}(text: string): number | string {
  const number = Number.parseFloat(text);
  return Number.isNaN(number) ? text : number;
}`;
}

/**
 * `model-modifiers`: what a lazy field shows, whose native `change` listener writes the model
 * first (ADR-0149, ADR-0154). The field keeps what the person types as a draft, and shows its state
 * once the listener clears the draft, whatever the component's own listeners wrote to the state: the
 * cleared draft renders the field even where the state ends as it was, as Vue sets a field's value
 * after each commit.
 */
export function modelDraftHelper(name: string, names: ModelDraftNames): string {
	return `/**
 * What a lazy field shows: what the person types, until its \`change\` listener writes the state and
 * clears the draft, or the state changes. Gives back the field's props and the draft's setter.
 */
function ${name}(value: unknown): [
  {
    value: string;
    onInput: (event: ${names.SyntheticEvent}<HTMLInputElement | HTMLTextAreaElement>) => void;
  },
  (draft: null) => void,
] {
  const [draft, setDraft] = ${names.useState}<string | null>(null);
  const [shown, setShown] = ${names.useState}(value);
  if (!Object.is(shown, value)) {
    setShown(value);
    setDraft(null);
  }
  return [
    {
      value: draft ?? String(value ?? ""),
      onInput: (event) => setDraft(event.currentTarget.value),
    },
    setDraft,
  ];
}`;
}
