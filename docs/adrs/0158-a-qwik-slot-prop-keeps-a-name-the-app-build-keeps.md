# ADR-0158: A Qwik slot prop keeps a name the app's build keeps

- **Status:** Accepted
- **Date:** 2026-12-19
- **Plan:** §4.3 (Composition), §6 (Qwik); P1, P2, P6; amends ADR-0054 (its "As built" line on
  Qwik's loader names)

## Context

Qwik passes a named slot as a QRL render prop, `<slot>$` (ADR-0054). Qwik's Vite plugin runs the
optimizer with a list of context names on an app's build, and turns each `$` segment whose name
starts with one into a no-op QRL. The client build strips `useServer`, `route`, `server`,
`action$`, `loader$`, `zod$`, `validator$` and `globalAction$`. The server build strips
`useClient`, `useBrowser`, `useVisibleTask`, `client`, `browser` and `event$` (`@qwik.dev/core`
2.0.0-rc.5, `dist/optimizer.mjs:578`, `:587` and `:932`). A `lib` build strips nothing.

So a parent's fill of a slot named `action`, passed as `action$={() => …}`, renders nothing in an
app's client build, and calling it throws `Code(Q14)`. A package built in `lib` mode keeps it,
which is why the corpus and a package's tests didn't show it. ADR-0054 renamed only the local
binding of such a slot, `actionSlot$`, for `qwik/loader-location`, and kept the prop `action$`.

## Decision

- A slot's Qwik prop is `<slot>$` unless an app's client or server build would strip that name.
  Then it is `<slot>Slot$`, like `actionSlot$`, and `slot<Slot>$`, like `slotRoute$`, where the
  slot's own name starts with a stripped name, so no suffix escapes it (`route`, `server`,
  `client`).
- The component declares, reads and tests the prop under that name, and its parents fill it
  under the same name. Both compute it from the slot's name alone, `slotProp`.
- The lists live in one constant, `STRIPPED_CONTEXT_NAMES` in
  `packages/target-qwik/src/composition.ts`. A unit test fails when Qwik's plugin no longer holds
  them, and another runs the optimizer with them on a parent's fills.
- Two render-prop slots of one component that would take one prop, like `action` and
  `actionSlot`, are UF1002 at the second slot, and the component emits nothing (P2).

```tsx
// slots/fallback: Notice's `action` slot, and Board's fill of it
export interface NoticeSlots {
  actionSlot$?: QRL<() => JSXOutput>;
}
<Notice label="Build" actionSlot$={() => <a href="#logs">See the logs</a>}>
```

## Consequences

**Positive:**

- A slot named `action`, `loader`, `route`, `client` or the like renders in an app's Qwik build,
  as on the other six targets.
- The local binding is the prop itself, so `qwik/loader-location` needs no rule of its own.

**Negative:**

- A Qwik consumer that passed `action$` to a compiled component passes `actionSlot$`. The old
  name never rendered in an app's client build.
- A new entry in Qwik's lists changes the constant, and the prop of the slots it matches.

## Alternatives considered

- **Keep `<slot>$` and make Qwik keep it.** The list is the Vite plugin's, which a component can't
  change.
- **Report a slot named like a stripped name.** It pushes a rename onto every author, on every
  target, for a Qwik-only limit.
- **`<slot>Slot$` alone.** `routeSlot$`, `serverSlot$` and `clientSlot$` still start with a
  stripped name.
