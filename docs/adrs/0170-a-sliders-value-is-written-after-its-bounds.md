# ADR-0170: A slider's value is written after its bounds

- **Status:** Accepted, amended by ADR-0172
- **Date:** 2026-12-22
- **Plan:** §4.3 (Two-way binding), §6, §9 M3; G2, P1, P4, P6; ADR-0039, ADR-0054, ADR-0118; amends
  ADR-0148 (where a range input's value prints on Solid 2) and ADR-0152 (how a range input shows its
  model on Angular)

## Context

A slider with no bounds yet runs from 0 to 100 in steps of 1. The browser fits a value to those as
it's set, and doesn't bring it back when the real bound arrives. So a slider with a `max` of 200 and
a model of 150 started at 100 wherever the value was written first:

- **Solid 2** writes bound attributes in the order they print, and the `v-model` printed where the
  source has it. A `max` after it came too late.
- **Solid and Qwik** do the same on an element with a spread, like a component's root, which spreads
  what its consumer passes (ADR-0118).
- **Angular** sets every property binding of an element before its attribute bindings. `[value]`
  always came before `[attr.max]`, whatever the source's order.

A bound `min` and a bound `step` failed the same way. React, Vue, Svelte and Astro were right.

## Decision

**A slider's value is written after its bound `min`, `max` and `step`.** A slider is an `<input>`
whose static `type` is `range`.

- **Solid, Solid 2 and Qwik** print the `v-model` right after the last bound `min`, `max` or `step`,
  where one follows it in the source. `jsxAttributes` in `@unframework.dev/codegen` does it for a
  dialect that sets `writesInOrder`. An object spread counts when its type declares one of the
  three, since it prints key by key (ADR-0039).
- **Angular** binds `[ufNumberText]` on a slider, as on a number field. The `NumberText` directive
  sets the value from `ngOnChanges`, which runs once the element's attributes are set.
- **Every other element** keeps the source's order.

```tsx
<input type="range" v-model={level.value} max={top.value} />

// Solid 2
<input type="range" max={top()} value={untrack(level)} ref={modelText(level, setLevel, { number: true })} />
```

## Consequences

**Positive:**

- A slider starts at its model on every target, wherever the source writes its bounds
  (`models/range-bounds`).
- On Angular, that includes a bound the component's consumer passes.

**Negative:**

- On Solid, Solid 2 and Qwik, a slider's attributes can print in another order than the source's.
- Every Angular component with a slider imports the `NumberText` directive, also where its bounds
  are static.
- A click that raises a model and its `max` together now shows the new model on Solid 2, on Angular
  and on a root slider on Solid. Vue still shows the old `max`.

**Open:**

- On Solid and Qwik, a bound that the consumer passes still comes after the value. It arrives in the
  spread of what falls through, which prints last.
- A slider whose `type` is bound keeps the source's order.

## Alternatives considered

- **The rule in each target.** Three targets need the same one, and targets never import each other.
- **The order for every JSX target.** React is right in any order, and its output should follow the
  source (G2).
- **`[max]`, `[min]` and `[step]` as Angular properties.** Angular would write them in source order,
  so a `max` after the `v-model` would still be late.
- **The Angular directive only where a bound is bound.** It needs one more rule, and has to know
  what a consumer may pass.
- **Setting the value again from `modelText`.** It writes the value twice.
