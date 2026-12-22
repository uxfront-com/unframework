# ADR-0154: A field printed more than once on Qwik keeps its copies apart

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** §4.3 (Two-way binding, Lists, Slots), §6, §9 M3; G2, P1, P2, P4, P6, P7; ADR-0054,
  ADR-0100, ADR-0121, ADR-0126, ADR-0128, ADR-0153; amends ADR-0054 and ADR-0152 (how a text field
  with a modifier, or a number field, shows its model on Qwik)

## Context

On Qwik, `modelText.shown` reads a field through a `ref` signal, so the field keeps a half-typed
number (ADR-0054, ADR-0152). The component declares one signal per `v-model`. A list, or a slot that
the child may render more than once (ADR-0126), prints one `v-model` many times, so every copy wrote
its element into the same signal.

Render reads that signal, so each write rendered the component again. Qwik applies such a `ref` on
every render, since it never stores the prop. With two copies, each write differed from the last,
and the page froze as it mounted.

## Decision

Where one `v-model` may be on the page more than once, the copy the person types in keeps its own
text, and every other copy shows the model.

- **Which fields.** A text control that goes through `modelText`, in a list, in a list around its
  component, or in a fill of a slot that the child's API calls `repeated`. A child whose API can't be
  read counts as repeating its slots. Any other field keeps its signal.
- **Where the copies are.** A `Set` in `useConstant`, declared in the component's body. No render
  follows it.
- **What they show.** A shared helper, `modelCopies`, has two functions. `shown` gives every copy one
  `value`: the model's text, or `undefined` while the focused copy keeps text of its own, so Qwik
  sets none. `show` runs in the `ref`, on every render. It adds the copy, and sets it to the model's
  text unless it has the focus.
- **One `ref`.** The field's own template ref is filled in the same function, and render never reads
  it. As a `<Transition>`'s child, that function is the last argument of `transition`, and casts the
  `Element` it's handed.

```tsx
const manyCopies = useConstant((): Set<HTMLInputElement> => new Set());

{
	rows.map((row) => (
		<input
			key={row}
			ref={(element) => modelCopies.show(manyCopies, element, currentMany)}
			value={modelCopies.shown(manyCopies, currentMany, { number: true })}
		/>
	));
}
```

## Consequences

**Positive:**

- A list of such fields mounts, and an edit to one shows in the others, as on Vue
  (`models/shared-in-list`).
- A half-typed `-`, `2e3` or a trimmed field's space stays in the copy it's typed in
  (`packages/target-qwik/test/behaviour.browser.test.ts`).
- The output of a field printed once doesn't change.

**Negative:**

- It needs Qwik to run a `ref` function on every render, as 2.0.0-rc.5 does. The tests above fail if
  an upgrade changes that.
- The set keeps copies that have left the page until the component goes.
- A copy the person leaves holding `2.0` keeps it until a later render. Vue tidies it at once. A field
  printed once differs the same way.

## Alternatives considered

- **An object of elements by the list's keys.** A repeated slot has no key to go by, so it would need
  a second rule.
- **No `ref`.** It's the smallest change, but a half-typed number is lost.
- **The control the person changed last,** as `showModel` keeps it (ADR-0153). `value` would know which
  copy to keep, but the others would still show their old number beside a `-`.
- **A component per field, with its own signal.** A Qwik developer wouldn't write one (G2).
- **A diagnostic.** The other targets run the shape.
