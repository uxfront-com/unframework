# The Astro target

What to watch for when you change `packages/target-astro`, the Astro target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

Static, with no client runtime: state is a constant of its initial value, and listeners, refs,
effects, hooks and emits are dropped with what only they reach. `interactivity` is unsupported
(info), so interactive tests are skipped by capability. `useId` counts on `Astro.locals`. SSR runs
through the Container API. Composition is static: a child is a default import of its own `.astro`
file (`Astro.self` when it renders itself), a scoped slot is a render prop named as the slot, or
`<slot>Slot` where that name is a reserved word or one of the child's props (`defaultSlot`), and a
component that forwards slots renders its child once per set of slots present, since Astro hoists
every slot its content names. Every element or component root takes `class`, `style` and the rest of
`Astro.props` unless `inheritAttrs` is off: `Props` extends the element's `HTMLAttributes` from
`astro/types`, every declared name is destructured, and the root spreads the rest, `{...attrs}`, the
styled parents' scope attributes with it (ADR-0118). Astro writes every attribute it is given and
the browser keeps the first, so the root takes each of its own only where the consumer passes no key
(`"type" in Astro.props ? type : "button"`), so the consumer's `undefined` removes it, a bare
boolean attribute Astro doesn't know passes on as `""`, and a listener that falls through is dropped
(UF4001, info). A root that spreads no rest picks the scope attributes out of `Astro.props`
(`child-root-scope`, emulated by `scopeAttributes`, with `withoutScope` on a `...rest` element); a
source type named `Props` becomes `OwnProps`. The scoped sheet is a frontmatter import, which the
Container API leaves out, so the browser render command puts each imported sheet before the markup
(ADR-0063). Models are props that render their initial state, and a key is its value's type. A provider wraps
its markup in the shared `ContextScope`, which renders it inside a scope of Node's
`AsyncLocalStorage`, and `inject` reads the scope it renders in, by the key's description
(ADR-0143): it's the one helper that imports more than Astro. A `style` bound to a value is Astro's own `style`, through
`styleObject` where an object spread merges it, and a class collection goes to `class:list`.

## Change what Astro emits

1. Edit `packages/target-astro/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/astro/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
