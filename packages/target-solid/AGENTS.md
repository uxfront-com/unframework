# The Solid target

What to watch for when you change `packages/target-solid`, the Solid target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

Solid 1.9, selected as `solid` or `solid@1`; Solid 2 is a target of its own, `solid@2` (the next
row). The props are a proxy (`mergeProps`), so never destructure them: every read is `props.x`. A
list is the shared `KeyedFor`, whose rows follow the source's `key` (`keyed-identity`, emulated,
ADR-0096), and a row is an object of getters, `item.value` and `item.index`, which TypeScript
narrows as a prop. Client code has no `batch`: watchers coalesce a run's writes through the inline
`createWatcher`, a scheduler as Vue's (`interactivity`, emulated), and Solid renders each write as
it is made; narrowed branches take accessor callbacks, not `keyed`, and a read a condition narrows
takes `!`; template refs are `T | null` `let`s the ref callback empties on cleanup.

Composition: slots are props (`children`, named props and render functions, whose props are getters
a fill reads as `slotProps.x`, never destructured, ADR-0184), resolved with `children()` where tested
or with fallback, per row inside a list; a model is `value` and `onValueChange` over a local signal while unbound; `splitProps` takes the declared props, events,
slots and models out, with a name passed on to a root component's declaration that the root sets
itself, read with a key test (ADR-0130), and the root spreads the others after its own attributes,
so the consumer's win, the styled parents' scope attributes with them, and only a slider's `value`
prints after them, `value={others.value ?? untrack(level)}`, since the browser fits it to the bounds
the consumer passes (ADR-0172), and Solid compiles it through `spread`, while `class` and `style` merge into the root from `props` (ADR-0118). A root that spreads
no rest picks the scope attributes out of `props` (`child-root-scope`, emulated by
`scopeAttributes`, with `restAttributes` on a `...rest` element), and a ref on a child that exposes
nothing holds the root element, which the spread hands it beside the root's own `ref` callback; a
`<select>`'s options take `selected`, through `selectOptions` where a component, a slot or an
interpolation renders them, and a `<textarea>` holds its text on the server, since Solid's server
writes `value` as an attribute, and takes a `textCaret` ref that puts its caret after its text
(ADR-0095); expose is `props.ref?.(api)` in `untrack`; context is `createContext` with the provider
around the template, a ref provided as a `value` getter; `<component is>` is `<Dynamic>`.

Listeners: Solid takes one prop per event, so a `v-model` is its element's first listener of its
event, in one event prop with the element's one plain listener, or from the `ref` callback before
any others (ADR-0146). Never print a second prop of an event: Solid drops one of them, with no error.

Styles: the output imports its sheet after its other imports. A `style` bound to a value goes
through `styleProperties`, which writes kebab-case keys, `cx` reads an array's entries where a class
part may be a collection, and a vendor-prefixed key is `-webkit-x`.

## Change what Solid emits

1. Edit `packages/target-solid/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/solid/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
