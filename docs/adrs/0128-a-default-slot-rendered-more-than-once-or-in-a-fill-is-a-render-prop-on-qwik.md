# ADR-0128: On Qwik, a default slot rendered more than once at a time, or inside a fill a child renders, is a render prop

- **Status:** Accepted, amended by ADR-0144
- **Date:** 2026-12-01
- **Plan:** §4.3 (Slots, Composition), §5 (the API), §6 (Qwik); P2, P4, P6; ADR-0053, ADR-0055;
  amends ADR-0054 (the default slot without props is `<Slot />` on Qwik) and extends ADR-0126 (adds
  `inFill` beside `repeated`)

## Context

ADR-0054 writes the default slot without props as `<Slot />` on Qwik. Qwik projects a parent's
content once, so one `<Slot />` shows it in one place only, and a second `<Slot />` shows nothing.
ADR-0126 marks a slot the component may render more than once at a time `repeated`, and Angular
reads it. On Qwik the same forms render the slot once or not at all, with no diagnostic (P2):

- **A list's rows**, like `{items.map((item) => <li key={item}>{slots.default?.()}</li>)}`.
- **Two places at once**, like a header and a footer, or the two branches a `<Transition>`
  animates while one leaves.
- **A fill a child renders more than once at a time.**

One more form fails on Qwik alone. A named or scoped fill is a QRL the child calls inside its own
render, so a `<Slot />` in it projects the child's default content, not the parent's:

<!-- prettier-ignore -->
```tsx
<OnceSlot label={label}>
  {{ text: (shown) => <span class="once-fill">{slots.default?.() ?? shown.label}</span> }}
</OnceSlot>
```

`OnceSlot` renders the fill once, so ADR-0126 doesn't mark it `repeated`, on purpose: Angular
renders it right with `<ng-content>`. Widening `repeated` to cover it would change Angular's output.

## Decision

**D1. The API says whether a component renders a slot inside a fill a child renders.** `ApiSlot` and
`SlotDeclaration` take `inFill: true` when the component renders an outlet of the slot:

- inside a named or scoped fill of a child, or
- inside the default fill of a child whose own default slot is `inFill`.

A default fill of any other child doesn't count: Qwik projects it in the parent's own render, so a
`<Slot />` there reaches the parent's content. A forwarded slot isn't an outlet, and doesn't count.

The analyser reads `inFill` with `repeated`, in the same pass over the returned JSX and the same
fixpoint over the module's components (ADR-0126 D2), and the lowering copies it onto the
declaration. It is set on any slot, so the fact doesn't depend on which target reads it, and only
Qwik reads it, for the default slot.

**D2. Qwik writes a `repeated` or `inFill` default slot as `default$`.** Such a default slot without
props is the QRL render prop `default$`, as a scoped default slot is: declared in `<Name>Slots` as
`default$?: QRL<() => JSXOutput>`, rendered `{default$?.()}`, with a fallback
`{default$?.() ?? fallback}`.

**D3. A parent fills it with `default$`.** A parent that fills the default slot of a child whose
`ApiSlot` is `repeated` or `inFill` writes `default$={() => …}`, a `$` scope like any other fill,
not children. It reads the child's API from its imports, or the child's declaration where the module
declares it.

A `<component is>` whose component candidates take the default fill differently, one
as `default$` and another as children, writes one tag per candidate, each with only the fill it
takes: `Tag === Rows ? <Rows … default$={…} /> : <Plain …>…</Plain>`. A candidate that doesn't
declare `default$` would otherwise take it in its rest and spread it on its root (ADR-0118).

**D4. Every other default slot keeps `<Slot />`.** A default slot the component renders once,
outside any fill a child renders, compiles as before. Testing or forwarding a `default$` slot stays
`default-slot-presence`, unsupported on Qwik (an error), as on Angular.

For example, from the corpus case `slots/repeated-default`, `RowList` renders its default slot in
each row:

<!-- prettier-ignore -->
```tsx
{items.map((item) => (
  <li key={item}>
    {item} {default$?.()}
  </li>
))}
```

and its parent fills it with:

<!-- prettier-ignore -->
```tsx
<RowList
  label="Produce"
  items={["Apples", "Pears", "Plums"]}
  default$={() => <em>fresh</em>}
/>
```

`OnceAction`, whose default slot is `inFill`, renders
`text$={(shown) => <span class="once-fill">{default$?.() ?? shown.label}</span>}`, and its parent
passes `default$={() => "Press once"}`.

## Consequences

**Positive:**

- The default slot renders the fill in each place on Qwik, like the other six targets, in all five
  forms of `slots/repeated-default`. A hand-written Qwik consumer that passes `default$` is checked
  at L4.
- `dynamic/mixed-default-slot` runs a `<component is>` whose candidates take the default fill
  differently on all seven targets.
- Every other component keeps its Qwik API and output, and the other targets' outputs don't change.

**Negative:**

- The Qwik API of a component with a `repeated` or `inFill` default slot changes: a hand-written
  consumer passes `default$`, and children passed as they are render nothing.
- A refactor can change a component's Qwik API: moving the default slot into a list, beside a second
  outlet or into a child's fill makes it `default$`.
- The IR gains a field, and the snapshots of components that render a slot inside a named or scoped
  fill gain it.
- Codegen's JSX dialect takes one more optional hook, `defaultFillAsProp`, which only Qwik sets.

## Alternatives considered

- **A diagnostic at the outlet's span.** It makes the difference loud, but leaves the forms unusable
  on Qwik, where the other targets render them.
- **Widening `repeated` to the fill form.** One flag, but it changes Angular's output for a scoped
  fill that its child renders once, which Angular renders right with `<ng-content>`.
- **A flag decided in the Qwik target.** A parent in another file reads only the child's API, so it
  couldn't tell whether to pass `default$`, as ADR-0126 found for Angular.
- **Every default slot as `default$`.** One form, but it changes the Qwik API of every component
  with a default slot, most of which render it once.
- **Forwarding `<Slot />` into the child's children for the fill form.** It collides with the
  child's own default slot and breaks its fallback.
- **Passing both the children and `default$` to a `<component is>` whose candidates disagree.** The
  candidate that doesn't declare `default$` spreads the QRL on its root.
