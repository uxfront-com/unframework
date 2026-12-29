# ADR-0184: Solid passes a scoped slot's props as getters

- **Status:** Accepted
- **Date:** 2026-12-29
- **Plan:** §4.3 (Slots), §6, §7.2 L4, L8 and L12; G2, P1, P4, P7; ADR-0033, ADR-0096, ADR-0102; amends
  ADR-0054 (how both Solid targets call a scoped slot and write its fill) and ADR-0108 (a directive in
  a scoped fill now runs `updated` on Solid too, and `directives/fill-props` leaves the quarantine)

## Context

Both Solid targets called a scoped slot with values, `props.option?.({ option: option.value })`, and
wrote its fill with the source's own parameter, `({ option }) => …`. Solid read `option.value` in the
effect that renders the slot. So when a child gave one row new props, Solid ran the whole fill again
and replaced its elements. A field in that row lost its focus, text and caret, and a directive there
ran `unmounted` and `mounted`. Every other target that updates in the browser patches the elements it
has.

Solid's own answer is how it passes props to a component: an object of getters, which the component
reads where it renders each value and never destructures. Both halves are needed. Getters alone still
run a destructured fill again, since destructuring reads them all at once.

## Decision

Both Solid targets write a scoped slot this way, each in its own `src/scoped-slots.ts`.

- **The child passes a getter for each value that reads something.** A value that reads nothing (a
  literal, `[1, 2]`, `undefined`) stays a property, and a quoted key stays quoted.
- **A destructured fill takes one parameter, `slotProps`,** and reads each name through it, by the key
  the name is bound from (`slotProps["data-id"]`). The name is claimed from the file's scope. A fill
  that reads none of its names takes no parameter, and `(entry) => …` stays as it is.
- **A getter returns its prop's declared type, unless its value is a plain read.** TypeScript types a
  property's value from what the slot declares, and not a getter's body, so
  `` `${width()}px` `` would be a `string`. A plain read is a member path or a call with no arguments, of
  no constant, whose literal or enum type a getter widens. The type is the member's own where the slot
  declares an object type, and an indexed access where it names one (`RowProps["size"]`).
- **Where that type may be a union, the getter returns its value's own type.** The union's members can
  type one key differently, and only one of them fits the call. The value is checked against all of
  them, ``return `${width()}em` satisfies Extract<Shape, { size?: unknown }>["size"]``, which types a
  template literal or a tuple as a property's value is typed. A constant takes `typeof`, since its
  literal would still widen.
- **A name that an expression reads both inside and outside a nested function is a parameter there.**
  TypeScript keeps a test's narrowing of a parameter in a nested function, and not of a property:
  `((tip) => (tip ? tags.map((tag) => tag + tip.text) : null))(slotProps.tip)`. A condition's `when` is
  one such function, around its tests and the object they narrow, `{ tip }`.
- **The slot's public type doesn't change,** so a native app's fills still compile and still show new
  values.

<!-- prettier-ignore -->
```tsx
// The child
{props.option?.({
  get option() {
    return option.value;
  },
})}

// The parent
option={(slotProps) => <span title={slotProps.option.label}>{slotProps.option.label}</span>}
```

## Consequences

**Positive:**

- New props for one call update the text, attributes and branches that read them, on the same
  elements. `slots/scoped-updates` checks a field's focus, text and caret on every target, and
  `slots/scoped-types` checks the getters' types.
- The Solid quarantines are empty.

**Negative:**

- A getter runs on each read. So a slot prop built in the call (`{ pair: [a, b] }`) is a new object
  each time a fill reads it, and comparing two reads by identity is false. Solid's component props
  behave the same way.
- The outputs are longer, since the formatter writes each getter on three lines.
- A fill written by hand that destructures its props still gets new elements. It shows the new values,
  as before. A Solid app reads `slotProps.option` to keep them.
- A spread in a slot's props (`slots.option?.({ ...option })`) is still copied as the slot is called, so
  a new object for it still replaces the fill's elements. The semantics page declares it.

**Open:**

- Whether a spread can pass getters too. Solid 1's `mergeProps` reads its sources late, but takes an
  `undefined` for a missing value, so `{ ...option, note: undefined }` would show the option's note.

## Alternatives considered

- **`<Dynamic component={props.option} … />` in the child.** Solid runs a component untracked, so a
  fill written by hand that destructures its props would stop showing new values.
- **Declaring the difference as a capability cell (P4).** It would keep losing what a user types, where
  Solid has an idiom that doesn't.
- **Changing `jsxFillValue` in codegen.** React uses it too, and only Solid needs this form (P6).
- **Marking a fill's narrowed names in the analyzer.** It doesn't track their types, and the rule for
  nested functions needs only the expression's syntax.
