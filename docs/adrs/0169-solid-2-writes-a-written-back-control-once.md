# ADR-0169: Solid 2 writes a control's first state once where a listener may write it back

- **Status:** Accepted
- **Date:** 2026-12-22
- **Plan:** §4.3 (Two-way binding), §6, §9 M3; G2, P1, P4, P6; ADR-0054, ADR-0118, ADR-0121,
  ADR-0148, ADR-0153; amends ADR-0054 (a choice's `v-model` and `selectOptions` on Solid 2) and
  ADR-0148 (the plain fields that use `modelText`)

## Context

Solid 2's development build warns `UNCOMMITTED_INPUT_OVERWRITTEN` when it writes the value it wrote
last time over a control that has changed since. That's what happens when a person checks a box and
a listener unchecks it: the model goes `false`, `true`, `false` before one flush. The box is right,
and the console says the input was lost.

ADR-0148 fixed a text field whose own `onInput` writes its model back. The warning stayed for a
checkbox, a radio and a `<select>`, for a listener around the control, and for a `defineModel` that
its consumer writes back.

## Decision

**A control that may be written back within its own event writes its first state once.** A helper in
its `ref` shows the model after each flush. Solid then has no bound value to compare.

| The control                    | It prints                                                              | The helper               |
| ------------------------------ | ---------------------------------------------------------------------- | ------------------------ |
| A text field, a `<textarea>`   | `value`, as ADR-0148 has it                                            | `modelText`              |
| A checkbox, a radio, a group's | `checked={/* @static */ untrack(terms)}`, or on the server by a spread | `modelChecked`, new      |
| A `<select>`                   | Each option's `selected={/* @static */ untrack(() => …)}`              | `selectOptions`, as well |

`writtenBack` in `packages/target-solid2/src/write-backs.ts` finds those controls:

- **The model is a `defineModel`.** The compiler sees the child alone, so it can't tell which
  consumer writes it back.
- **A DOM listener of the control's event** is on the control, on an element around it or on a
  component around it, whose root takes it (ADR-0118). The event is `input` for text and `change` for
  a choice. The listener counts where any client code of the component writes the model, since it may
  fire another event, like `requestSubmit()` or `blur()`, whose listener is the writer.
- **A listener of a component's own event** is around the control, and writes the model itself or
  through the functions it calls. The component may emit it from the control's event.
- **Another radio of the same model counts.** The browser unchecks one radio when the person picks
  another, so they go together.

Every other control keeps its bound `value` or `checked`.

**`selectOptions` does what the bound `selected` did.** It also watches the options' text, which is
the value of an option without one, and it compares an array's values as strings, as it does a single
one.

```tsx
<input
	type="checkbox"
	checked={/* @static */ untrack(terms)}
	onChange={(event) => {
		setTerms(event.currentTarget.checked);
		setTerms(false);
	}}
	ref={modelChecked(terms)}
/>
```

## Consequences

**Positive:**

- A listener can refuse or correct a choice or a text, and the console stays clean. A real loss on
  any other control still warns.
- A library's fields say nothing when an app clears them.
- A `<select>` shows no option once the chosen option's text changes away from the model, as on Vue.
  Solid 2 showed the first one.

**Negative:**

- Every control on a `defineModel` prints a helper, also where no consumer writes it back. Six
  components of the corpus that never warned change, by 68 bytes less to 151 bytes more each.
- Some other controls get a helper they never need, like a field with an `onInput` of its own in a
  form that a button resets.

**Open:**

- These can still log the warning, with the right state: a function the component exposes, which a
  parent calls from a listener around it; a model shared with a component around the control through
  `v-model:name`; a `document` listener, when a script dispatches the event; and a component's
  listener that only fires another event, whose listener is the writer.

## Alternatives considered

- **Bound values for a `defineModel`.** Outputs stay shorter, and a library's field warns in each app
  that clears it.
- **`writeBacks` of `@unframework.dev/codegen` (ADR-0153).** It answers a wider question for Angular
  and Qwik, and counts watchers and other later writes, which Solid 2 never warns about. It also
  leaves out a listener that only fires the event whose listener writes.
- **`flush()` between the two writes.** A watcher would run for each write. On Vue it stays silent
  when a model is written away and back.
- **Set the control at the end of the listener,** as Solid's message suggests. ADR-0148 rejected it,
  and a listener around the control may not know the control.
- **The helper on every control.** Most are never written back, and `checked` with `onChange` is what
  a Solid developer writes (G2).
