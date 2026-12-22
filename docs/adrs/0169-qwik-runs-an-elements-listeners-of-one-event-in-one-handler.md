# ADR-0169: Qwik runs an element's listeners of one event in one handler

- **Status:** Accepted
- **Date:** 2026-12-22
- **Plan:** §4.3 (Events, Two-way binding, Composition), §6 (fallthrough attributes), §9 M2 and M3;
  G2, P1, P2, P4, P7; ADR-0050, ADR-0054, ADR-0094, ADR-0121, ADR-0130, ADR-0153; amends ADR-0118
  (a consumer's listener on Qwik, and Qwik's `fallthrough` cell)

## Context

A component's root ran its own listener and its consumer's as two entries of one prop,
`onClick$={[$(own), onClick$]}`, and a `v-model`'s write went before either in the same way. Qwik's
loader (`dispatch` in `qwikloader.js`, 2.0.0-rc.5) holds back an element's later handlers once one of
them returns a promise, as every `$` handler does. It holds them back for that element only, so the
handlers of its ancestors run at once.

So a `<form>` heard an event before the consumer of the field inside it. The DOM and the six other
targets run every listener of the field first.

A `sync$` returns no promise, so it holds nothing back (ADR-0094).

## Decision

On an element, the listeners of one event and scope print as one `$` handler. It runs the
`v-model`'s write, the element's own listeners in attribute order, then the consumer's. Where a
`sync$` runs too, the prop is an array and the `$` handler is its last entry:

1. the element's own controls, `sync$(…)`
2. the consumer's `sync$` listeners, which the shared `syncListeners` picks at render
3. the `$` handler, which calls the consumer's other listeners with the shared `runListeners`

```tsx
onClick$={[
  ...syncListeners(onClick$),
  $((event, element) => {
    onPress$?.();
    runListeners(onClick$, event, element);
  }),
]}
```

- **The consumer's `sync$` runs as Qwik dispatches the event,** before the component's own `$` code.
  A `preventDefault()` in the handler would come too late on the handler's first run.
- **The consumer's `$` listeners start in order.** None waits for the one before, as in the DOM.
- **`syncListeners` is spread.** Qwik flattens an array in a listener prop one level only, and a
  wrapper passes the whole array on to its own root.
- **`_isSyncQrl` tells a `sync$` apart.** Both helpers import it from `@qwik.dev/core/internal`, and
  no component does. It's Qwik's own test, and the only one that holds on a resumed page: there
  `getSymbol()` returns the function's index, not `<sync>`. Qwik is pinned exactly (ADR-0094).
  The type check fails if an upgrade moves the name, and `test/ssr/resume-listeners.test.ts` if it
  changes what it means.
- **Qwik's `fallthrough` cell is `emulated`,** by `runListeners`.

## Consequences

**Positive:**

- A listener on an ancestor hears an event last, as on every other target
  (`fallthrough/listener-order`, `fallthrough/change-listeners`).
- A consumer's `preventDefault()` works on the first event too, before any code has loaded.

**Negative:**

- Qwik no longer renders between a control's write and the listeners after it. That render put a
  control back where a listener undid the edit. ADR-0153's `showModel` and `passModel` do it now, so
  this order depends on them.
- The component's own listener sees `event.defaultPrevented` as `true` where the consumer prevents
  the event. In the DOM, the consumer's listener runs after it.
- A listener that throws stops the ones after it in the handler, the consumer's too. The DOM runs
  them all.
- An output that listens to an event its consumer may listen to imports a helper module.

## Alternatives considered

- **Keep the array and declare the order as a difference (P4).** Qwik can keep the order, so there's
  nothing to declare.
- **Run the consumer's `sync$` in the handler too.** Its control then runs after the dispatch, on the
  handler's first run.
- **Await each of the consumer's listeners.** The next one would run after the ancestors' again.
- **Bind each control straight to its model, in place of `showModel`.** Qwik then writes the value as
  an attribute when it creates the control, which ADR-0054 avoids. It also misses checkbox groups,
  selects and a field with a modifier.
