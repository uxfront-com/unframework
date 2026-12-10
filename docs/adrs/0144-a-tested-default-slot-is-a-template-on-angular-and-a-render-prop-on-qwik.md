# ADR-0144: A tested default slot is a template on Angular and a render prop on Qwik

- **Status:** Accepted
- **Date:** 2026-12-10
- **Plan:** §4.3 (Slots, Composition), §5 (the API), §6 (Angular, Qwik); P1, P2, P4, P6; ADR-0053;
  amends ADR-0054 (the default slot's presence), ADR-0055 (the `default-slot-presence` row),
  ADR-0056 (the default slot on Angular), ADR-0124 (D2's forwarded default slot), ADR-0126 and
  ADR-0128 (adds `tested` beside `repeated` and `inFill`)

## Context

ADR-0055 declares `default-slot-presence` unsupported on Angular and Qwik, an error. Angular can't
tell whether `<ng-content>` got content, and Qwik's `<Slot />` can't either. So a component that
tests `slots.default`, or forwards its default slot, doesn't compile there. A named slot works on
both, since it's a template on Angular and a render prop on Qwik, and whether one was passed is
known before render.

ADR-0126 and ADR-0128 already make a default slot a template on Angular and `default$` on Qwik when
`<ng-content>` or `<Slot />` can't do the job. Presence is one more such job.

The other five targets don't agree on what "filled" means either. Vue and Svelte read the fill the
consumer wrote. React reads `children != null`, so a fill that renders `null` or `false` reads as
empty, and Solid's `children()` also reads `""` as empty. Astro drops a fill that's only whitespace.

## Decision

**D1. `tested`.** The analyzer sets `tested` on a slot the component reads as a value: a test of
`slots.<name>`, or a forward of it to a child, through a slot object or as `{slots.default?.()}`
alone. It's set beside `repeated` and `inFill`, in the API and on the declaration, so a parent in
another file reads the same answer.

**D2. Angular and Qwik.** A `tested` default slot is a template on Angular,
`ng-template[uf<Component>Default]` read with `contentChild`, and `default$` on Qwik, as a
`repeated` one is. Its presence is `this.defaultTemplate()` and `default$`, and both cells are
`native`.

**D3. Filled is what the consumer wrote.** A default fill is left out when it's empty as written:
no children, only whitespace, `{null}`, `{undefined}`, `<></>`, or `{{ default: () => … }}` that
returns one of these. Any other fill fills the slot, even one that renders nothing at run time.

React, Solid and Solid2 mark such a fill, `<>{…}</>` and `{[…]}`, where the child is `tested`: one
conditional, one expression or one named slot's outlet. Solid and Solid2 mark any fill of one child
but an element or text, since `children()` reads what a fill renders: a component element is what
the component returns, and the server's `For` renders an empty list as `undefined`. A fill that is
only the default slot's outlet isn't marked, so a forwarded default slot keeps its own presence.

**D4. Forwarding.** Every forward of the default slot compiles:

| Form                                            | Angular                                                                        | Qwik                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------ |
| F1, into a child's template or `default$`       | `@if (this.defaultTemplate(); as template)` around the child's `<ng-template>` | `default$={default$}`                            |
| F2, into a child's `<ng-content>` or `<Slot />` | the child once per presence, the outlet in the filled one                      | `default$ ? <Box>{default$?.()}</Box> : <Box />` |
| F3, into a named slot                           | the named-slot forward, from `this.defaultTemplate()`                          | `title$={default$}`                              |
| F4 and F5, through `<component is>`             | F1 or F3 in each `@case`, and F2's two copies of the `@switch`                 | F1 to F3 per candidate (ADR-0128 D3)             |

F2 writes the child twice since both frameworks count any projected node as content, an empty
`@if` and an expression that renders nothing included. A fill kept where the slot is absent would
hide the child's fallback.

**D5. Hand-written consumers.** Vue, Svelte and Astro consumers fill the slot by passing content.
React and Solid consumers get their framework's rule: `null`, `undefined` or `false` children (and
`""` on Solid) read as empty.

An Angular consumer passes `<ng-template uf<Component>Default>`, and a Qwik one
`default$={() => …}`. Children passed to either render nothing.

The corpus cases `slots/presence`, `slots/presence-empty`, `slots/forwarding` and
`dynamic/forwarding` pin each form.

## Consequences

**Positive:**

- `slots.default ? … : null` compiles and behaves the same on all seven targets, server render
  and hydration included.
- Every forward of the default slot works on Angular and Qwik.

**Negative:**

- A tested default slot is part of the component's Angular and Qwik API. Testing it changes what
  hand-written consumers pass, as `repeated` does. Inkline's `ICheckbox` and `ISwitch` pay this when
  they test their default slot.
- On React, Solid and Solid2, a compiled consumer that passes a fill that's empty at run time to a
  `tested` child now shows the filled branch.
- On Vue, React, Svelte, Solid and Solid2, a compiled `<X> </X>` no longer passes `" "`, for any
  child.

## Alternatives considered

- **A DOM probe after content init.** It reads after render, so the server's markup differs from
  the client's and change detection trips on Angular (P4).
- **An input the consumer passes.** A hand-written consumer can't be made to pass it, and it would
  be a second presence channel beside the one named slots use (P3).
- **Qwik's `ISsrComponentFrame.hasSlot`.** It's `@internal` and server-only.
- **Filled is what renders.** Angular and Qwik can't know it before render, and Vue, Svelte and
  Astro would change.
