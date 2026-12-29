# The Qwik target

What to watch for when you change `packages/target-qwik`, the Qwik target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

Experimental and pinned exactly (2.0 release candidate, ADR-0094). Respect the QRL `$` capture rules
and `track` in tasks: local functions that client code calls are `$()` QRLs, awaited where the call
is a statement or its value is used, written in place where a later listener or a task must not
wait, and held in `useConstant` when handed to `addEventListener`; statements are ordered so no `$`
scope captures a later declaration. A control at the top of a listener becomes a `preventdefault:`
attribute (a `sync$` handler on a component's listener), one under a test of the event a `sync$`
handler before the `$` one, and any other is `conditional-event-control` (an error). Hooks, post
effects and `watchEffect` are `useVisibleTask$`, `onUnmounted` last. The adapter preloads every QRL,
so a listener's first run is declared, not tested (ADR-0050). L3 runs the real optimizer, which
lowers destructured defaults to `??`.

Composition: the default slot is `<Slot />`, which Qwik projects once, so a default slot that is
`repeated` or `inFill`, or `tested`, which `<Slot />` can't answer (ADR-0144), is the render prop
`default$`, which a parent fills `default$={() => …}`, a forward into a child's `<Slot />` writes
the child once per presence, and
a `<component is>` over components that take the default fill differently is one tag per candidate
(ADR-0128); other slots are QRL render props (`title$`), and one whose `<slot>$` an app's Qwik build
strips (`STRIPPED_CONTEXT_NAMES`) is `<slot>Slot$` or `slot<Slot>$`, in the component and its parents
alike (ADR-0158). A model is a prop and `on<Model>Change$`, read through a `useComputed$` and
written through a `$()` setter; form controls read their model through a local in render, so Qwik
sets the property, and a `v-model` and a listener of its event share one prop, the model's handler
first, and a focused lazy field keeps its text only until it commits (ADR-0150), and a
half-typed `-` stays, since `modelText.shown` gives no value for text that reads as `""` (ADR-0152), and such a
field that a list or a `repeated` slot prints more than once goes through `modelCopies`, since a `ref`
signal that render reads and every copy writes renders forever (ADR-0154), and a model the component's own
code can write back is shown again by `showModel` in a task, or by `passModel` on a component (ADR-0153). Every component with one root takes `class`, `style` and its props' rest, typed
`Omit<PropsOf<"button">, …>` (`PropsOf<typeof Base>` through a root component that isn't generic,
which keeps the names passed on to its declarations, ADR-0130, and the attributes of every tag a
generic one may render, whose props `PropsOf` can't infer) and spread last on the root, so the
consumer's attribute wins, the styled parents' scope attributes with it, and only a slider's `value`
prints after it, `value={attributes.value ?? …}`, since the browser fits it to the bounds the
consumer passes (ADR-0172), and a consumer's listener
of an event the root listens to runs after its own, outside the root's capture or passive group
(ADR-0118), in one `$` handler, since the loader runs an ancestor's listener before an element's
second one: `onClick$={[...syncListeners(onClick$), $((event, element) => { …; runListeners(onClick$, event, element); })]}`
(ADR-0171). A root `<component is>` over tags takes `class`, `style`
and what every tag takes, spread on each branch, and a parent types the parameters of the listeners
it passes one, which each tag types for itself (ADR-0119, ADR-0122). Expose fills a `ref` signal
through `exposeRef`, and a ref on a component that exposes nothing is Qwik's own element ref, passed
on in the rest or filled beside the root's own, and a root component that carries the own ref takes
one signal, `ref ?? own`, since Qwik serialises a component's props, with a visible task that fills
the own one. A conditional or a `<component is>` that a sibling follows sits in its own fragment,
because Qwik's diff moves the siblings of a node it replaces, and a `<component is>` with listeners
of its own is one tag per candidate, each with only the attributes its tag takes.

Styles: `useStyles$(styles)` attaches the sheet imported with `?inline`, and a root that spreads no
rest picks its styled parents' scope attributes out of its props (`child-root-scope`, emulated by
`scopeAttributes`, with `restAttributes` on a `...rest` element); sheets load in render order, so
`sheet-order` is unsupported (UF4002, info). A `style` bound to a value is Qwik's own `style`,
through `styleObject` where an object spread merges it, a class collection is Qwik's own `class`,
and a vendor-prefixed key is `WebkitX`.

## Change what Qwik emits

1. Edit `packages/target-qwik/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/qwik/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
