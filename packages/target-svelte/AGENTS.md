# The Svelte target

What to watch for when you change `packages/target-svelte`, the Svelte target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

Runes mode is forced (`<svelte:options runes>`). State not known to be a primitive is `$state.raw`,
the setup's reads of props and state go through `untrack`, watchers are `$effect.pre` with their own
previous value, and `onUnmounted` is `onMount`'s teardown, never `onDestroy`, printed after the
watchers it must follow. `once` goes through a shared guard (`event-once`, emulated), every id
derived from `$props.id()` has a suffix, and template refs are `T | null` `let`s. Svelte drops
whitespace and unmatched selectors, so the printer and the compiler-owned CSS scoping handle them.
Never `class:` directives: they remove a token a dynamic class adds (ADR-0038).

Composition: slots are snippet props (`{@render}`), and a slot whose name a source binding takes is
read as `<slot>Snippet`; models are `$bindable` with Svelte's bindings, and number or modified
fields go through `modelText`, with an input's first value read once into attributes it spreads,
`{...xField}`, for the server, out of the template's render effect, which would write it back once
hydrated, and a textarea's read in the template, since the server writes a spread `value` as an
attribute a textarea doesn't show (ADR-0095). `class` and `style` are props merged into the root,
through `mergeStyle` where the root has a style of its own. The other attributes and listeners a
component does not declare are its props' rest, typed from `svelte/elements` but for its own names
and spread last on the root, so the consumer's win, the styled parents' scope attributes with them,
and a listener of the root's own calls the consumer's after its own code (ADR-0118). A component
that passes names on to its root component's declarations types the rest as `ComponentProps<typeof
Base>`, and declares a model it passes on as a `$bindable` of that component's default, bound on it
(ADR-0130). A root that spreads no rest picks the scope attributes out of `$props()`
(`child-root-scope`, emulated by `scopeAttributes`, with `restAttributes` on a `...rest` element),
which a parent passes in an object spread, `{...{ "data-uf-<id>": "" }}`, since svelte-check rejects
a prop the child does not declare. A child that exposes nothing takes a `$bindable` `ref` prop its
root binds, and a parent binds it with `bind:ref`. A key is `Symbol("…") as symbol & { readonly
__value: T }` in `<script module>`, read with `getContext<(typeof Key)["__value"]>`, and a provided
ref is a `refObject`. A recursive component imports its own file, which Svelte's L5 configuration
alone allows. A `<component is>` whose condition reads a block's variable is an `{#if}` chain.

Styles: the instance script imports the sheet, never Svelte's own `<style>`, which drops the
selectors it cannot match, and sibling children's sheets are imported sorted, so they load in Vue's
order. A `style` bound to a value goes through `styleText`, and a class collection is Svelte's own
`class`.

## Change what Svelte emits

1. Edit `packages/target-svelte/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/svelte/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
