# ADR-0150: A text field shows its model after its own listener

- **Status:** Accepted, amended by ADR-0152, ADR-0153 and ADR-0154
- **Date:** 2026-12-16
- **Plan:** §4.3 (Events, Two-way binding), §6, §9 M2 and M3; G2, P1, P2, P4, P6, P7; ADR-0054,
  ADR-0056, ADR-0060, ADR-0121, ADR-0149; amends ADR-0054 (what a bound text field shows on React,
  Angular and Qwik)

## Context

A field's own listener runs after its `v-model` writes the model (ADR-0146, ADR-0149), so it can
clear, clamp or uppercase what the person typed. The listener often leaves the value the model had
before the edit: a tag field that empties after each tag holds `""` before and after. Vue sets the
field's value from the model after such a run. Three targets kept the typed text, so the field and
its model disagreed:

- **React, through `useModelText`.** The hook replaces the text when a render brings a new value. A
  model that changes and changes back within one event brings none.
- **Angular, on every text field.** One render covers both writes, so the bound value is the one
  Angular set last, and it sets nothing.
- **Qwik, on a lazy field committed with Enter.** `modelText.shown` kept the text of any focused
  lazy field, committed or not.

## Decision

On these three targets a text field shows its model once its own listeners have run, where the
component's own code writes that model.

- **React.** `onChange` and `onBlur` of `useModelText` return a function that takes the model and
  shows it by the rule the hook applies on a render. The field's handler calls it last, after the
  element's listeners and its consumer's, and no early return skips it. The last value the parent
  gave stays the hook's reference, so a parent that applies a change late, or ignores it, wipes
  nothing.
- **Angular.** The field's template listener ends with a shared helper, `showModelText`. It sets
  `field.value` only where the model's text differs, since a half-typed `-` reads as `""`. It ends
  the listener of `input`, or of `change` for a lazy field.
- **Angular, a lazy field's `blur` and `focusout`.** They end the same way, with `left: true`: a
  window that loses focus fires both with no `change`. The field is still the active element there,
  and keeps its draft.
- **Qwik.** `modelText` remembers the lazy fields whose text is committed, until their next `input`.
  `shown` keeps a focused field's text only while it's a draft.

```tsx
onChange={(event) => {
	const show = aliasField.onChange(event);
	aliasRef.current = "";
	setAlias(aliasRef.current);
	show(aliasRef.current);
}}
```

## Consequences

**Positive:**

- A field can be cleared or corrected from its own listener on every target that runs in the
  browser (`models/write-back`).
- An output whose component doesn't write the model itself is as it was, but for the two helpers.

**Negative:**

- The rule stops at the field's own listeners. On Angular and Qwik, a field keeps the typed text
  where a watcher or a listener around it writes the model back. On Angular, so does one whose own
  listener does it after an `await` that resolves at once, and a checkbox, a radio or a select.
  They're outside the contract.
- `useModelText.ts` and Qwik's `modelText.ts` change in every tree that has one.

## Alternatives considered

- **An Angular directive that sets the field on each write of its signal.** It would reach watchers
  and outer listeners too. It also puts an attribute and an import on every text field, for a case
  most never meet (G2).
- **`detectChanges()` between the write and the listener on Angular.** It renders twice for each key,
  and runs the watchers earlier.
- **Counting the field's own write as the value shown on React.** The hook then can't tell a parent
  that is late from one that corrects, and wipes the typed text.
- **Dropping Qwik's focus rule for lazy fields.** Any render would wipe what the person is typing.
