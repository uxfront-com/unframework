# ADR-0132: `closedby` and a bound `playsinline` land with Vue 3.5.46

- **Status:** Accepted
- **Date:** 2026-12-01
- **Plan:** §4.3, §6 (Qwik); P2, P4, P6; ADR-0023, ADR-0037; amends ADR-0037 (its list of names
  the types don't declare names `closedby`, and its list of unbindable booleans names
  `playsinline`)

## Context

The `vue` entry of the `catalog:` and the umbrella's `@vue/runtime-dom` move from 3.5.43 to 3.5.46 together.
The authoring types are vendored from `@vue/runtime-dom` (ADR-0023), so the bump changes the
source language in two places, each through a rule ADR-0037 already sets:

- **`<dialog closedby>`.** Vue 3.5.46's types declare
  `closedby?: 'any' | 'closerequest' | 'none' | undefined` on `<dialog>`. ADR-0037 keeps a name a
  typed target lacks out of the language (UF1002) "until the types declare them". Vue was the only
  `TypedFramework` that lacked it: React's, Svelte's, Solid's, Solid 2's and Astro's types declare
  it too. Qwik 2.0.0-rc.5's types don't, and Angular doesn't type a static attribute or an
  `[attr.closedby]` binding.
- **A bound `playsinline`.** Vue 3.5.46 adds `playsinline` to `specialBooleanAttrs`, so its
  `isBooleanAttr` now knows it, and Vue renders `:playsinline="false"` as no attribute, where 3.5.43
  rendered `playsinline="false"`. Svelte's `DOM_BOOLEAN_ATTRIBUTES` already lists it. ADR-0037's
  `BINDABLE_BOOLEAN_ATTRIBUTES` are the booleans both read that way, and the analyser's conformance
  test derives that set from both runtimes, so it fails until `playsinline` joins it.

Vue 3.5.46 also adds `disablepictureinpicture` and `disableremoteplayback` to `isBooleanAttr`.
Neither is in the HTML vocabulary's boolean attributes, so nothing changes for them.

## Decision

**D1. `closedby` is accepted on `<dialog>`, static or bound, on every target.** It leaves
`UNDECLARED_ATTRIBUTES`, and joins the string-only attributes, so a number bound to it is UF3018.
Its tokens stay the analyser's enumerated ones (`any`, `closerequest`, `none`).

Six targets write it as a plain attribute. **Qwik writes it as an object spread**, through
`QWIK_UNTYPED_ATTRIBUTES`, which is ADR-0037's rule for an attribute one target's types lack on one
element, as for Qwik's `enterkeyhint`, `<input form>` and `<input list>`:

<!-- prettier-ignore -->
```tsx
<dialog open {...{ closedby: "any" }}>
```

**D2. `playsinline` can be bound.** It joins `BINDABLE_BOOLEAN_ATTRIBUTES`, so a bound
`playsinline` compiles where it was UF1002. `hidden`, `itemscope` and the `shadowroot*` attributes
stay unbindable.

A bound value renders as presence on every target. React writes `playsInline`, Qwik `playsInline`
through `QWIK_BOOLEAN_ATTRIBUTES`, Angular `[attr.playsinline]="value ? '' : null"`, and Astro's
renderer already knows it as a boolean.

## Consequences

**Positive:**

- A `<dialog>` takes the `closedby` attribute the platform and every typed target but Qwik now
  type, without a diagnostic.
- A `<video>` can bind `playsinline`, which ADR-0037 listed among the bindings HTML allows that
  authors lost.
- Neither decision adds a rule: each one applies ADR-0037's.

**Negative:**

- The language widens in a published package. A source that relied on UF1002 for either name now
  compiles.
- Qwik's output for `closedby` is a spread, which a Qwik developer would write only because the
  types lack the name. It goes back to a plain attribute when Qwik's types declare it, and the Qwik
  target's attribute test fails then, since it checks each untyped attribute is still needed.
- The vendored types and `BINDABLE_BOOLEAN_ATTRIBUTES` now hold for Vue 3.5.46 and later, not
  3.5.43: an older `vue` renders a bound `playsinline` of `false` as `="false"`.

## Alternatives considered

- **Keep `closedby` at UF1002 because of Qwik.** It would need Qwik added to `TypedFramework`, a new
  rule, and it would hide a name that six targets and the authoring types accept. ADR-0037 already
  answers one target's missing name with a spread on that target.
- **Keep `playsinline` unbindable.** `BINDABLE_BOOLEAN_ATTRIBUTES` would then be narrower than its
  own rule, and the conformance test that derives it from Vue and Svelte would fail.
- **Bump `@vue/runtime-dom` alone.** The authoring types would declare `closedby` while the Vue
  target rendered with 3.5.43, and the language would follow two Vue versions at once.

## Evidence

- `pnpm --filter @uxfront/unframework vendor:jsx` adds the `closedby` line to
  `DialogHTMLAttributes`, and nothing else but the header.
- `packages/analyzer/test/m1-conformance.test.ts` ("can be bound exactly where Vue and Svelte both
  render false as no attribute", "are the attributes the vendored types declare as strings only")
  and `packages/analyzer/test/types-conformance.test.ts` ("rejects a name for the frameworks whose
  types lack it, and only those") fail on the bump alone, and pass with D1 and D2.
- `packages/target-qwik/test/attributes.test.ts` finds `closedby` a gap in Qwik's types on the bump
  alone, and passes with the spread.
- The corpus cases `bindings/dialog-closedby` and `bindings/bound-playsinline` run both on all seven
  targets.
