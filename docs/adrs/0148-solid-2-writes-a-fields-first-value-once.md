# ADR-0148: Solid 2 writes a `modelText` field's first value once

- **Status:** Accepted, amended by ADR-0169, ADR-0170
- **Date:** 2026-12-16
- **Plan:** §4.3 (Two-way binding), §6, §9 M3; G2, P1, P4, P6; ADR-0054, ADR-0095, ADR-0102,
  ADR-0118, ADR-0146; amends ADR-0054 (a `v-model`'s first value on Solid 2) and ADR-0146 (the
  fields `modelText` listens for on Solid 2)

## Context

Solid 2 puts an element's bound attributes in one effect. When one of them changes, it writes the
element's `value` again too, even where the value is the same. Solid's development build warns
`UNCOMMITTED_INPUT_OVERWRITTEN` when that replaces what the user typed.

A text field often shows text its model doesn't hold yet: a lazy field before its `change`, a
trimmed one after a space, a number one at `1.` or `-`. With another attribute changing at each key,
Solid 2 emptied the lazy field and lost the space and the decimal point. Every other target keeps
the text.

A field with no modifier has the same problem in some types. A date's `value` is empty until the
whole date is typed, so the field couldn't be filled in by keyboard. A browser strips a space from an
email's or a URL's `value`, so `a b` became `ba`.

A plain field whose own `onInput` clears its model showed the right text, and logged the warning.

## Decision

**A field that uses `modelText` writes its first value once.** The helper keeps it in step after.

| The element         | It prints                                         | Why                                                                                 |
| ------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Prints no spread    | `value={/* @static */ untrack(city)}`             | Solid's compiler takes a static value out of the effect                             |
| Prints a spread     | `{...(isServer ? { value: untrack(city) } : {})}` | Solid applies a spread element's `value` again even when it's static                |
| Is a `type="range"` | `value={untrack(level)}`, as before               | A static value is written before a bound `max`, and the browser would then clamp it |

- **An element prints a spread** where it takes what falls through (ADR-0118), or the scope
  attributes of its styled parents (ADR-0063). An object spread in the source prints key by key
  (ADR-0039), so it doesn't count.
- **`modelText` shows the first value in the browser**, in its `ref` callback, where the field isn't
  in the page yet. A hydrated field is in the page already, so it keeps the server's text, or what
  the user typed before the page hydrated.

**Two kinds of plain text field use `modelText` too**, as `modelText(due, setDue, {})`:

- A field with a static `type` of `date`, `datetime-local`, `month`, `time`, `week`, `email` or `url`.
- A field with a bubble `input` listener of its own, where the component's client code writes its
  model.

Every other plain field keeps `value` and `onInput`.

```tsx
<input
	type="text"
	value={/* @static */ untrack(city)}
	ref={modelText(city, setCity, { lazy: true })}
	data-keys={keys()}
/>
```

## Consequences

**Positive:**

- Typed text stays on Solid 2 whatever else changes on the field, as on the other targets.
- A field that its own listener clears logs nothing.

**Negative:**

- A date, time, email or URL field's output is longer: `models/text-field` grows from 994 to 1,553
  bytes.
- `@static` is the default of the compiler's `staticMarker` option, which its README lists and
  doesn't explain. `models/kept-drafts` fails if a later version drops it.
- A component that writes a field's model anywhere in its client code gets `modelText` on that field
  once it has an `onInput`, even where that listener doesn't write it.

**Open:**

- A field whose `type` is bound keeps `value` and `onInput`, so it can still lose text as a date or
  an email field.
- A lazy range input goes back to its model when another attribute changes during a drag. Vue's does
  too, and Solid 2 also logs the warning.
- A checkbox, a radio or a select can log the warning with the right state. So can a plain field
  that a listener on another element clears.

## Alternatives considered

- **`defaultValue`,** which Solid's warning suggests. It leaves a `value` attribute that Vue's page
  doesn't have, and a textarea started empty.
- **Set the element's value at the end of the listener,** as Solid's guide shows. It needs a rule of
  its own for an `await`, an early return and a `once` listener.
- **`modelText` on every text field.** Most fields never lose anything, and `value` with `onInput` is
  what a Solid developer writes (G2).
