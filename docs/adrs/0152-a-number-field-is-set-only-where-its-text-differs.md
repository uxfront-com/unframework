# ADR-0152: A number field is set only where its text differs

- **Status:** Accepted, amended by ADR-0154, ADR-0170
- **Date:** 2026-12-17
- **Plan:** §4.3 (Two-way binding), §6, §9 M3; G2, P1, P4, P6, P7; ADR-0054, ADR-0121; amends
  ADR-0054 and ADR-0150 (how a number field shows its model on Angular and Qwik)

## Context

The browser gives a half-typed `-` or `2e` in an `<input type="number">` the value `""`, so its
model becomes `""` too. Chromium gives `1.` that value on macOS, and `1` on Linux. Vue compares the
field's value with the model, finds both empty and sets nothing.

Angular and Qwik compare a bound value with the one they set last, never with the field. Typed over
a `1`, a `-` changed the bound value from `"1"` to `""`. Both set `""`, which wiped the `-`, so `-5`
became `5`, `2e0` became `0` and, on macOS, `1.5` became `5`.

## Decision

On Angular and Qwik, a number field that already reads as its model's text is left alone.

- **Angular.** A number field binds `[ufNumberText]` in place of `[value]`. That's the input of a
  shared directive, `NumberText`, which sets the field where its text differs. It always sets the
  first text, since the server's HTML needs the `value=""` of an empty field.
- **Angular, every other field.** A range input holds no half-typed text, and a text field with
  `v-model_number` can be read. Both keep `[value]`.
- **Qwik.** `modelText.shown` returns `undefined` where the field keeps its own text and that text
  reads as `""`. Qwik then removes the `value` attribute and leaves the property. The next text
  differs from `undefined`, so Qwik always sets it, even one the field held before the `-`.

```html
<input
	type="number"
	#tempField
	[ufNumberText]="modelText(tempField, this.temp(), { number: true })"
	(input)="writeModelText(this.temp, tempField, { number: true })"
/>
```

## Consequences

**Positive:**

- `-5`, `1.5` and `2e0` typed over a number stay in the field and reach the model, as on Vue
  (`models/number-retyped`).
- A model set elsewhere still shows, over a typed number and over a lone `-`.

**Negative:**

- A component with a number `v-model` imports one more directive on Angular, and Qwik's
  `modelText.ts` changes in every tree that has one.
- A lone `-` stays in the field once it loses focus, as on React and Svelte. Vue clears it there.
- On Qwik, a server-rendered field that has been empty has no `value` attribute left, so a form's
  native reset would empty it, where it showed the first number before.

## Alternatives considered

- **Not writing the model while the number is half typed.** The model would keep `1` where Vue's
  becomes `""`.
- **Returning Angular's last value from `modelText`.** A button that then sets that same number
  changes no binding, so the field would keep the `-`.
- **An Angular directive that takes over `[value]`.** It would also match a number field with no
  `v-model`.
- **The directive on every Angular text field.** ADR-0150 rejected that, and only a number field has
  text that can't be read.
- **Testing `validity.badInput` on Qwik.** An empty `value` covers the half-typed and the empty
  field with one test.
