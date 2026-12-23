# ADR-0172: A slider's value is written after what its consumer passes

- **Status:** Accepted
- **Date:** 2026-12-22
- **Plan:** §4.3 (Two-way binding, Composition), §6 (fallthrough attributes), §9 M3; G2, P1, P4, P6;
  ADR-0054, ADR-0136, ADR-0154; amends ADR-0118 (on Solid and Qwik, a slider's `value` prints after
  the spread) and ADR-0170 (a bound the consumer passes)

## Context

ADR-0170 writes a slider's value after the `min`, `max` and `step` the component binds itself. It left
one case open. On Solid and Qwik, what a consumer passes arrives in a spread that prints last
(ADR-0118), so its bounds came after the value. The browser had fitted the value to its default 0 to
100 by then.

A slider component with a model of 150, used as `<Fader max={top.value} />`, showed 100:

- **Solid**, wherever the component spreads what its consumer passes.
- **Qwik**, on an element inside the root that spreads `{...rest}`, and on a root slider in a list.

`min` and `step` failed the same way. The other targets were right.

## Decision

**On Solid and Qwik, a slider that spreads what its consumer passes prints its `value` after that
spread, and reads the consumer's `value` first.** A slider is an `<input>` whose static `type` is
`range`, as in ADR-0170.

- **Only `value` moves.** The `ref`, the listeners, the `class` and the `style` stay where they are,
  so whose `ref` and listeners win doesn't change.
- **A consumer's `value` that holds something wins,** as any attribute of the consumer's does
  (ADR-0118). Only a native app can pass one, since a `.uf.tsx` consumer gets UF1002.
- **A consumer's `value` that is `null` or `undefined` leaves the model.** Before, `null` put the
  slider at the middle of its range on both targets, and `undefined` did on Qwik.
- **A component that declares `value`,** as `defineModel("value")` does, prints its model alone. The
  spread holds no `value` there.
- **Each target does it for itself.** It only needs to know which attribute it printed is the
  slider's value.

```tsx
// Solid
<input type="range" ref={modelText(level, setLevel, { number: true })} {...others} value={others.value ?? untrack(level)} />

// Qwik
<input type="range" ref={…} onInput$={…} {...attributes} value={attributes.value ?? modelText.shown(levelInput.value, currentLevel, { number: true })} />
```

## Consequences

**Positive:**

- A slider component starts at its model on every target, whichever bounds its consumer passes
  (`models/range-bounds-passed`).

**Negative:**

- A slider's `value` is the one attribute that follows the spread, and it's a longer expression.
- On Qwik, one click that raises a rest slider's model and the `max` its consumer passes now shows the
  new model, as React, Svelte, Solid, Solid 2 and Angular do. Vue still shows the old `max`.

**Open:**

- A slider whose `type` is bound, or comes from the consumer, isn't covered. The compiler can't tell
  that it's a slider.

## Alternatives considered

- **The value after the spread, without the consumer's.** Shorter, but the consumer's `value` would
  stop winning (ADR-0118).
- **A test for whether the consumer passed `value` at all.** It keeps the middle of the range for
  `null`, where the slider disagrees with its model, and takes a longer expression.
- **Taking `min`, `max` and `step` out of the props and printing them first.** It adds three names to
  every slider component. On Qwik it also has to merge each with the component's own bound.
- **Setting the value again from `modelText`.** It writes the value twice, and changes a helper every
  text field shares.
- **A new field on `JsxDialect`.** Only two targets need this, and a public interface would grow for
  them.
