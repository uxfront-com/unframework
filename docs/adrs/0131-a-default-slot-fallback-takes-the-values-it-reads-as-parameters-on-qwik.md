# ADR-0131: On Qwik, a default slot's fallback takes the values it reads as parameters

- **Status:** Accepted
- **Date:** 2026-12-01
- **Plan:** §4.3 (Slots), §6 (Qwik); P2, P6, P7; amends ADR-0054 (the default slot's fallback is
  `<Slot>{label}</Slot>` on Qwik)

## Context

ADR-0054 writes a default slot's fallback as the `<Slot>`'s children on Qwik, so
`{slots.default?.() ?? label}` is `<Slot>{label}</Slot>`. That freezes the page in one common form:
a conditional that hides a branch whose fallback reads the value the condition tests.

<!-- prettier-ignore -->
```tsx
{user ? <b>{slots.default?.() ?? user.name}</b> : <i>{slots.default?.() ?? "Guest"}</i>}
```

When the parent sets `user` to `undefined` and leaves the slot empty, the tab stops responding.
Vitest's timeout runs on the same thread, so it never fires, and the whole browser project hangs.

The cause is in Qwik 2.0.0-rc.5's render scheduler, not in our output:

1. The optimiser compiles the fallback's `user.name` to a derived signal (`_fnSignal`).
2. When `user` changes, Qwik marks that signal's text node dirty, and the dirty bits climb through
   the slot's projection to `<b>` and `<p>`. In the same flush, the component's own render takes
   the other branch and deletes `<b>`.
3. `walkCursor` reaches the deleted `<b>`, which still has a dirty child. It goes down to the
   projection, which leads back up to `<p>` and `<b>`, and the bit is never cleared.
4. Every step of that cycle continues without running a chore, and Qwik checks its time budget only
   after a chore, so the loop never yields.

A paused debugger always shows `walkCursor` ← `processCursorQueue`, with the cursor on the deleted
`<b>` or on `<p>`. Reading `user?.name` freezes too, so the `undefined` read isn't the cause.

A signal of the component's own state freezes the same way. A fill doesn't, and neither does a static
fallback, because the projection then holds no dirty signal. Neither does a parent that removes the
whole component: only a removal by the component's own render triggers it.

This repro needs only Qwik. Render `App` on the client and click the button:

<!-- prettier-ignore -->
```tsx
// Greeting.tsx
import { Slot, component$ } from "@qwik.dev/core";
export default component$<{ user?: { name: string } }>(({ user }) => (
  <p>{user ? <b><Slot>{user.name}</Slot></b> : <i><Slot>Guest</Slot></i>}</p>
));

// App.tsx
import { component$, useSignal } from "@qwik.dev/core";
import Greeting from "./Greeting";
export default component$(() => {
  const signedIn = useSignal(true);
  const grace = { name: "Grace" };
  return (
    <>
      <Greeting user={signedIn.value ? grace : undefined} />
      <button onClick$={() => (signedIn.value = !signedIn.value)}>Toggle</button>
    </>
  );
});
```

2.0.0-rc.5 is Qwik's latest release, so there's no version to move to.

## Decision

**A default slot's fallback that reads a reactive binding takes each as a parameter of an arrow it
calls in place**, so the fallback holds no signal for Qwik to mark dirty:

<!-- prettier-ignore -->
```tsx
<Slot>{((user) => user.name)(user)}</Slot>
```

- **What counts as reactive:** a read of a prop, a model, a state, a derived value, an injected
  value, or a state or derived value a composable returns. These are the reads Qwik's output makes
  through its props or a signal. A fallback that reads none keeps its form, `<Slot>Guest</Slot>`.
- **The arguments are values.** A prop is passed as itself and keeps its name, so the parameter
  shadows it. TypeScript types the parameter from the argument, so the narrowing of the branch
  holds. A signal is passed as its value, `user.value`, under a name of its own, `userValue`, so a
  listener in the fallback still reads and writes the signal itself.
- **A plain prop is wrapped too,** as in `((label) => label)(label)`. Under a ternary or a
  `<component is>`, the component's own render can remove the slot, and Qwik's optimiser makes a
  signal of a bare prop read there as well.
- **The arrow declares what the render would declare before it returns,** like a
  `<component is>`'s `const Tag = …` or a form control's `const currentText = …`, so those
  declarations read the parameters too. Declared above the return, they would name a parameter
  outside its arrow.
- **Only the bindings the fallback's markup prints are parameters,** so none is left unused.
- **The fallback stays reactive.** The call reads the prop while the component renders, so the
  component renders again when it changes, and the fallback's text follows.
- The `default$` render prop of ADR-0128 is unchanged, since its `default$?.() ?? fallback` sits
  outside a `<Slot>`. A `<Slot />` without a fallback is unchanged too.

This is a declared workaround in `target-qwik` alone (P6). It adds no import and no helper (P7), and
`slot-fallback` stays `native` on Qwik, since the behaviour is the same on every target.

**Remove it** once a Qwik upgrade passes the repro above: the fallback then goes back to
ADR-0054's `<Slot>{label}</Slot>`.

## Consequences

**Positive:**

- On Qwik, a conditional can hide a branch whose fallback reads the value it tests, and the page
  shows the other branch's fallback. `dynamic/default-slot-branches` toggles its fallback-only
  `Greeting` on all seven targets.
- The narrowing holds without an assertion, and the output passes tsgo and Qwik's lint.

**Negative:**

- The output reads less plainly than ADR-0054's form, `((label) => label)(label)` most of all.
- A fallback's text updates through the component's render, not through a signal of its own. The
  result is the same, and a fallback is small.

**Open:**

- A Qwik store passed as a prop is still reactive as a parameter, since `_wrapProp` on it
  subscribes to the store. A change to the store that removes the branch in the same flush could
  still freeze. Unframework's props are values, and no case passes a store.
- A read that a dialect hook prints with the plan's own rules, like a directive's value or a
  transition's, still reads the binding. No case has one in a default slot's fallback.

## Alternatives considered

- **An alias, `const user_ = user`.** The optimiser inlines it back to the props, and it freezes.
- **A body arrow that closes over the props**, `const f = () => <span>{user.name}</span>`. Its JSX
  still compiles to a signal, and it freezes.
- **Keys on the branches, the `<Slot>` or a fragment around it.** Each freezes.
- **Making the slot the `default$` render prop (ADR-0128).** It works, but it changes how every
  parent fills the component, a public change for a bug in Qwik's scheduler.
- **`untrack()` around the read.** A fallback that only it reads would never render again, so it
  would go stale.
- **Hoisting `const name = user?.name`.** It rewrites the author's expression, and it loses the
  narrowing for anything beyond a property read.
