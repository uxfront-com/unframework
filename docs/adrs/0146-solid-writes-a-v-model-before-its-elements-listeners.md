# ADR-0146: Solid writes a `v-model` before its element's own listeners

- **Status:** Accepted, amended by ADR-0148 and ADR-0149
- **Date:** 2026-12-15
- **Plan:** §4.3 (Events, Two-way binding), §6, §9 M2 and M3; G2, P1, P2, P4, P6; ADR-0047,
  ADR-0054, ADR-0102, ADR-0118; amends ADR-0047 (an element's listeners of one event on Solid),
  ADR-0054 (a `v-model`'s listener on Solid) and ADR-0118 (a consumer's listener on Solid 2)

## Context

A control can have a `v-model` and a listener of its own of the same event, like
`v-model={agreed.value}` with `onChange`. Vue writes the model first, so the listener reads the new
value.

Both Solid targets printed two `onChange` props on that element, and Solid takes one prop for each
event. Solid 1.9 ran a checkbox's own listener before the write, and never ran a text field's own
`onInput`. Solid 2 never wrote the model. Nothing reported it, and the output failed Solid's types
(TS17001) and its lint (`solid/jsx-no-duplicate-props`).

ADR-0047's plan of an element's listeners counted the ones the author writes, and left out the one
its `v-model` prints.

## Decision

On Solid and Solid 2, a `v-model` is its element's first listener of its event. A plain listener is
a bubble one with no option, of an event the component doesn't also listen to natively.

| The element has                                                                 | It prints                                                                                  |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| A `v-model` that prints an event prop, and one plain listener of that event     | One prop: the write, then the listener's own code                                          |
| The same `v-model`, and any other bubble listeners of that event                | No prop: the `ref` adds the write, then each listener in attribute order, with its options |
| A `modelText` `v-model`, and a native bubble listener of an event it listens to | The `ref` calls `modelText`, then adds the element's listeners                             |
| A `modelText` `v-model`, and a plain `onInput`                                  | The prop, as before: `modelText` is native, and the delegated listener runs after it       |
| A capture listener beside the `v-model`'s prop                                  | The `ref` adds it: at the target it runs first and reads the old value, as on Vue          |

- **On the element that takes what falls through**, the same prop calls the consumer's listener
  last.
- **On Solid 2, the `ref` calls the consumer's listener of a native event** it adds bubble listeners
  of, last, and `omit` leaves that prop out of the spread. Solid 2 applies the whole spread before
  the `ref`, so the consumer's `change` would run before the element's own. A prop the component
  declares as its own event is no consumer's listener of the DOM's, so it's left out of this rule.
- **A listener that declares a name the write reads**, like a local `YEARLY` beside a radio's
  `value={YEARLY}`, runs as a function of its own after the write.

```tsx
checked={agreed()}
onChange={(event) => {
  setAgreed(event.currentTarget.checked);
  record(`agree ${agreed()}`);
}}
```

## Consequences

**Positive:**

- The listener reads the new value on every control, and neither it nor the write is lost.
- The order is in the code, so it doesn't depend on how Solid's compiler orders props.
- Two listeners of one native event on a Solid 2 root now run before the consumer's, with no
  `v-model` involved too.

**Negative:**

- Each Solid target has its own copy of the rules, since targets never import each other (P6). The
  shared case, `models/own-listeners`, and the same tests in each package keep them in step.
- On Solid 2, the consumer's listener takes a cast, since `addEventListener` types its event wider
  than Solid's prop does.

**Open:**

- On Solid 2, a consumer's `change` still runs before the write of a `v-model_lazy` root that has no
  listener of its own. Closed by ADR-0149: the `ref` calls it after `modelText`.

## Alternatives considered

- **Add every one from the `ref`.** It works for each shape, and the prop is what a Solid developer
  writes (G2). It also keeps `input` delegated.
- **One handler for every shape.** A `once` listener would need a guard in the handler, where the
  DOM's own option does the job.
- **A diagnostic for the pattern.** The source is valid, and Vue runs it as written.
