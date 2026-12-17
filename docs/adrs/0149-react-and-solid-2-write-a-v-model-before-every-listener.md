# ADR-0149: React and Solid 2 write a `v-model` before every listener

- **Status:** Accepted, amended by ADR-0155
- **Date:** 2026-12-16
- **Plan:** §4.3 (Events, Two-way binding, Composition), §6, §9 M2 and M3; G2, P1, P2, P4, P6;
  ADR-0054, ADR-0060, ADR-0118, ADR-0121, ADR-0146; amends ADR-0054 (where React writes a text
  field's `v-model`), ADR-0118 (a consumer's listener of a bound text root) and ADR-0146 (a
  consumer's `change` on a Solid 2 root with no listener of its own, its open item)

## Context

ADR-0146 settled the order on both Solid targets: the write, the element's own listeners, then the
consumer's. Three places still ran a listener before the write, where Vue's reads the new value:

- **React, a lazy field with its own `change` listener.** `useModelText` writes a lazy field as it
  loses focus, and the browser fires `change` before `blur`. The listener read the old value, and
  the write then replaced what the listener had written back.
- **React, a bound text field that is its component's root.** The write was in `onChange`, with the
  element's own `onInput` joined to it. A consumer's `onInput` stayed a prop of its own, and React
  dispatches `onInput` first.
- **Solid 2, a lazy root with no listener of its own.** The consumer's `onChange` stayed in the
  spread, which Solid 2 applies before the `ref` that calls `modelText`.

## Decision

A `v-model` is written before every bubble listener of its event on React and Solid 2: the
element's own first, then its consumer's, each once.

| The field                                                                  | It writes                                                        |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| React, `lazy`, with a bubble `change` listener of its own                  | In that native listener, before the listener's code              |
| React, any other `lazy` one                                                | As it loses focus, through `useModelText`, as before             |
| React, text that takes what falls through                                  | In `onInput`, then the element's own listener and the consumer's |
| React, any other text                                                      | In `onChange`, as before                                         |
| Solid 2, through `modelText`, on the element that takes what falls through | From the `ref`: `modelText`, then the consumer's listener        |

- **`useModelDraft` is a second React hook**, for the first row. It holds what the person types as a
  draft, and the field shows the draft or the state. The listener clears the draft once it has
  written, so the field shows what its own code wrote back, even a value the model already had.
- **The listener is declared once.** So a lazy `defineModel` it writes gets a mirror of its change
  callback, like `onTownChangeRef`.
- **A parent's state behind a child's `v-model:<name>` has a mirror** where client code reads it. A
  listener the parent passes beside it then reads the write.
- **`useModelText` takes `SyntheticEvent`** and reads `currentTarget`, since both props call it.
- **The Solid 2 rule covers `trim`, `number` and number inputs**, since `modelText` rewrites their
  field on `change`.

```tsx
listen(element, "change", (event) => {
	cityRef.current = (event.currentTarget as HTMLInputElement).value;
	setCity(cityRef.current);
	setCityDraft(null);
	record(`city ${cityRef.current}`);
});
```

## Consequences

**Positive:**

- The three orders are Vue's, and a listener can trim, clamp or uppercase a lazy field on React.
- Enter commits a lazy React field that has its own `change` listener, as on Vue.

**Negative:**

- React commits a lazy field at two different times, so the field's own listener decides whether
  Enter does.
- A `change` listener around a lazy field without a `change` listener of its own, like a form's,
  still reads the old value on React. The targets page says so.
- `useModelText.ts` changes in every React tree that has one.

## Alternatives considered

- **Write every lazy React field on the native `change`.** It adds a `ref` to each of them, and
  changes when React commits a field that has no listener to order.
- **Keep `useModelText` for the lazy field with a listener.** Its text follows the model only when
  the model changes, so a listener that writes the old value back left the typed text in the field.
- **Call the consumer's `onInput` from React's `onChange`.** The consumer would get an event of type
  `change`, behind a false cast.
