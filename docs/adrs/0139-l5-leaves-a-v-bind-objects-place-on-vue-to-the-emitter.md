# ADR-0139: L5 leaves a `v-bind` object's place on Vue to the emitter

- **Status:** Accepted
- **Date:** 2026-12-08
- **Plan:** §6 (fallthrough attributes), §7.2 (L5); G2, P4; ADR-0042, ADR-0118, ADR-0136; amends
  ADR-0042 (Vue's L5 sets `vue/attributes-order`'s `ignoreVBindObject`)

## Context

A component with `inheritAttrs: false` spreads its props' rest on one element or child component.
On Vue, the rest is `v-bind="restAttrs($attrs)"`, and the emitter binds it last, after the
element's own attributes and listeners (ADR-0118, ADR-0136). Vue compiles the template's order into
the order of `mergeProps`, which sets which value wins and which listener runs first. With
`@vue/compiler-dom` 3.5.46:

```
<C title="own" @change="a" v-bind="o" />  →  _mergeProps({ title: "own", onChange: a }, _ctx.o)
<C v-bind="o" title="own" @change="a" />  →  _mergeProps(_ctx.o, { title: "own", onChange: a })
```

Bound last, the rest merges as Vue's own fallthrough does on a root: the consumer's attribute wins,
and the consumer's listener runs after the element's own. The other six targets merge the same way.

ADR-0042 keeps `vue/attributes-order` on, with its default options. The rule leaves a `v-bind`
object out of the order check only when a plain attribute, a `v-bind:x` or a `v-model` sits right
next to it, since moving it would change which value wins. With a listener next to it, it checks
the object as an ordinary dynamic attribute, which goes before events. So a component whose own
`change` listener sits right before the rest fails L5 (eslint-plugin-vue 10.12.1):

```
<input type="checkbox" @change="emit('toggled')" v-bind="restAttrs($attrs)" />
vue/attributes-order: Attribute "v-bind" should go before "@change".
```

The rule's fix would move the rest before the listener, which flips both the listener order and
the winning value. The goldens passed until now only because a `v-model` or an attribute always
sat right before the rest.

## Decision

- **Vue's L5 sets `ignoreVBindObject: true` on `vue/attributes-order`** in
  `tests/toolchains/vue/eslint.config.js`. The rule no longer checks where a `v-bind` object goes,
  and still checks every other pair: a listener before an attribute, `ref` with `key`, `v-if`
  first and `v-html` last.
- **The emitter keeps the rest last** (ADR-0118), before `v-html` only.
- **No output silences its linter** (ADR-0042). This is configuration with its reason beside it,
  not a comment in an output.

```tsx
// Check.uf.tsx
<CheckControl v-model:checked={checked.value} onChange={() => emit("toggled")} {...rest} />
```

```vue
<!-- Vue -->
<CheckControl
	ref="checkControlComponent"
	v-model:checked="checked"
	@change="() => emit('toggled')"
	v-bind="restAttrs($attrs)"
/>
```

## Consequences

**Positive:**

- A component's own listener can sit beside its props' rest on Vue, as it can on the other six
  targets. `fallthrough/rest-own-listener` covers it on an element and on a child component.
- The output stays as a Vue developer writes "my listener first, then what the parent passes".

**Negative:**

- L5 no longer pins the place of a `v-bind` object: the props' rest, `v-bind="$attrs"` on a
  Suspense root, `rootAttrs` and `scopeAttrs`, and `{ appear: true }` (ADR-0100). The emitter's
  `orderAttributes` and the Vue goldens pin them, and L7 to L13 run the merged result.
- A later eslint-plugin-vue could drop the option. `packages/target-vue/test/lint.test.ts` accepts
  the shape, so that upgrade fails there first.

## Alternatives considered

- **`mergeProps` inside the spread**, as in
  `v-bind="mergeProps({ onChange: () => emit('toggled') }, restAttrs($attrs))"`. It keeps ADR-0042
  as it is, but the emitter would compile Vue's listener modifiers itself (`withModifiers`,
  `onChangeCapture`, `onChangeOnce`), vue-tsc would stop checking the own listener against the
  child's events, and every such script would import `mergeProps`. The output reads worse, for no
  change in behavior (G2).
- **Bind the rest before the listener**, as the rule's fix does. It runs the consumer's listener
  first and lets the element's own attribute win, which breaks ADR-0118's merge order.
- **A custom `order` option.** It can't put an object binding after events without moving every
  dynamic attribute after them too.
