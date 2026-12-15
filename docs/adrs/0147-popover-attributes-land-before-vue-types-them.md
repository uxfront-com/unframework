# ADR-0147: The popover attributes land before Vue types them

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** §4.3, §5.6 (layer 1), §6 (Vue); G2, P2, P4, P6; ADR-0017, ADR-0037, ADR-0118, ADR-0132,
  ADR-0139; amends ADR-0037 (a name only Vue's types lack no longer has to wait for Vue)

## Context

HTML opens a popover with three attributes: `popover` on any element, and `popovertarget` and
`popovertargetaction` on a `<button>` or an `<input>`. A component library needs all three in the
server's markup, so a button opens its popover before any script loads.

ADR-0037 kept them out of the language (UF1002), since Vue's element types don't declare them. It
gives one target's missing name an object spread on that target, as Qwik writes `closedby`
(ADR-0132), and it made Vue's missing names wait for two reasons:

- Vue's types are the authoring types too, so the source fails its own type-check.
- Vue's output fails L4 under strict templates.

Every other target types the three, or already writes them past its types, as Svelte does on an
`<input>`. Vue 3.5.46 doesn't declare them, and neither do Vue's `main` and `minor` branches. The
pull request that adds them, [vuejs/core#10977](https://github.com/vuejs/core/pull/10977), has been
open since May 2024 (read 2026-12-15), so waiting has no date.

## Decision

**D1. The three are accepted, static or bound, on elements and on components.** They leave
`UNDECLARED_ATTRIBUTES`. Their values keep ADR-0037's rules: `popover` is `auto` or `manual`,
`popovertargetaction` is `toggle`, `show` or `hide`, and `popover=""` is UF3004.

**D2. The authoring types declare them, in `jsx-runtime.ts`.** `popover` is on every HTML element,
and on no SVG one. The other two are on `<button>` and `<input>`. Custom elements take `popover`,
and `<component is>` and components take all three.

They're `OwnedKeys`, so the upstream's are omitted first: what Vue declares later changes nothing
for an author.

**D3. Vue's output binds them as one object,** from the table `VUE_UNTYPED_ATTRIBUTES` in
`@unframework.dev/codegen`. vue-tsc checks an object binding for no excess property, so the output
type-checks in an app that installs it and adds nothing.

- **Beside another object binding, it's `v-bind.attr`,** and it comes first, so the consumer's value
  wins. The other one, like `v-bind="$attrs"`, stays exactly as written, since vue-tsc types what a
  consumer passes from nothing else (ADR-0118). Vue's parser rejects two attributes of one name, and
  compares the names with their modifiers. On an object binding the modifier does nothing else.
- **It's `Object(…)` where vue-tsc checks no other attribute of the tag.** vue-tsc rejects an object
  that shares no key with the tag's type (TS2559), and `Object(…)` is `any`. A directive, `data-*`,
  a `key`, a `ref` and the other object binding don't count.

**D4. Once Vue declares a name, it goes back to a plain attribute.** A test in `target-vue`
type-checks each name of the table written plainly, and expects vue-tsc to reject it. It fails on
the Vue release that declares the name.

The name then leaves the table, and the authoring types stay as D2 has them.

<!-- prettier-ignore -->
```tsx
<button type="button" popovertarget="tips">Tips</button>
<div popover="manual">Bare</div>
<div popover="auto" {...rest}>{label}</div>
```

<!-- prettier-ignore -->
```vue
<button type="button" v-bind="{ popovertarget: 'tips' }">Tips</button>
<div v-bind="Object({ popover: 'manual' })">Bare</div>
<div v-bind.attr="Object({ popover: 'auto' })" v-bind="$attrs">{{ label }}</div>
```

## Consequences

**Positive:**

- A popover opens from the server's markup on every target, Astro included, with no script.
- The app that installs Vue's output changes no setting and no type.
- The next name that only Vue's types lack can take the same route: a line in the table, and one in
  the authoring types.

**Negative:**

- Vue's output reads less plainly than `popover="auto"`. A Vue developer would write the object only
  because the types lack the name.
- `v-bind.attr` beside `v-bind` relies on how Vue's parser compares names. If that changes, the
  corpus case `bindings/popover-attributes` fails L3, and `markup/vue.ts` is the one file to change.
- A consumer's own Vue template that writes `popovertarget` on a compiled component still meets
  Vue's gap under `strictTemplates`, which is off by default.

## Alternatives considered

- **Wait for Vue.** There is no date, and the attributes would stay out of the server's markup.
- **Augment Vue's types from the output.** It changes the types of the whole app that installs it,
  and clashes once Vue declares the names.
- **Allow them with `dataAttributes` in the tsconfig,** as the toolchain does for `accept-charset`.
  Each app would have to add them.
- **`@vue-expect-error` in the template.** It hides every other error on the tag.
- **One object for the names and `$attrs`, with its type declared.** It needs no parser detail, and
  each way to write the type broke a shape that passes today. From the child's tag, it rejects the
  child's own props. From the child's props, it's TS2590 on an async `<input>` that reads a prop.

## Evidence

- `packages/target-vue/test/untyped-attributes.test.ts` checks that vue-tsc 3.3.14 rejects each name
  written plainly (TS2353), and that each shape of D3 passes L3, L4 and L5.
- `bindings/popover-attributes` runs them on elements, components, a props' rest and async roots, on
  all eight targets. Its last test clicks a button and checks `:popover-open`.
- `tests/e2e/apps/astro/e2e/plugin/popover.spec.ts` opens a popover with JavaScript turned off.
