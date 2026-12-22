# The Angular target

What to watch for when you change `packages/target-angular`, the Angular target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

Inputs are set after construction: a default takes a transform so that `undefined` applies it, and
state, a setup `const` or a `let` that reads an input is read once in `ngOnInit`; watchers are
effects created there, and a read a condition narrows takes `!`. Listener options are attribute
directives (emulated); an element's several listeners of one event are one template listener that
chains their statements, a `once` one behind a guard; a handler method returns nothing, since
Angular prevents the default on `false`. Outputs keep the source's event names with the tuple
payload rule (ADR-0047), except a name a DOM event has, which takes the `uf` prefix (`ufChange`,
ADR-0056); a setup binding named like an output, the `class` and `style` inputs or a slot's query is
renamed, and a prop, model, event or exposed function named like a slot's query, a lifecycle hook,
the fallthrough inputs or another public name is UF2003. `nextTick` renders with
`ApplicationRef.tick()` in a microtask, and teardown runs in `ngOnDestroy`, before the outputs stop.
The host element wraps the root (`display: contents`, ADR-0010). There is no attribute spread, so
spreads are written out per key. Its template parser bounds the expression subset (ADR-0035).
TypeScript 6 checks the output. Virtual modules go through our ngtsc step (ADR-0027). Children are
`uf-<kebab>` selectors in `imports`, every prop bound so the host keeps no attribute; a child named
like the component, two children of one name, and two slots whose directives share an attribute
filled in one template are UF1104. The default slot without props is `<ng-content>`, unless the
component may render it more than once at a time (`repeated`, ADR-0126) or tests or forwards it
(`tested`, ADR-0144) or renders it inside a fill of a child that provides context (`wrapped`,
ADR-0157); every other slot, a scoped default one and a `repeated` or `tested` one
included, is an `ng-template` directive whose context guard types the consumer's `let-` variables
(an empty context without props), rendered through `ngTemplateOutlet` with the outlet's injector, so its content reads context from
where it renders (ADR-0157); a forward into a child's
`<ng-content>` writes the child once per presence. Models are `model()` and `[(x)]`, aliased
to the model's name where the binding has another; a native `v-model` binds `[value]` or
`[checked]`, a select's options `[defaultSelected]` and then `[selected]`, so a hydrated option
stays selected, a bound `<textarea>` takes the `TextCaret` directive, a number field binds `[ufNumberText]` of the
`NumberText` directive in place of `[value]`, so a half-typed `-` stays (ADR-0152), a slider binds it too, since Angular sets `[value]` before
`[attr.max]` and the browser would clamp it (ADR-0170), and its write runs first in
the element's one listener of its event, which ends with `showModel` where the component's own
code can write the model back, as a component's `(nameChange)` does with `showChildModel` (ADR-0153); a capture listener keeps its directive and runs first at
its target, as on Vue. `class` and `style` fall through as inputs merged into the root, and the host
clears both. The other attributes and native listeners come as the `ufAttributes` and `ufListeners`
inputs, which the `Fallthrough` directive (`[ufFallthrough]`), shared in `_unframework/`, sets on
the root, or on the props' rest's element, through `Renderer2`, the consumer's winning, and where
that element binds an attribute of the same name itself, it binds the consumer's value from the
record (`fallthrough`, emulated, ADR-0118). A parent binds both on the host, a root component passes
them on, and a hand-written consumer's plain attribute stays on the host, but for an `id` or `title`
the component has an input for, which the host clears (`clearedAttributes`, ADR-0156). A prop, model
or event passed on to a root component's declarations is an input, a model or an output of the
component's own, typed `ReturnType<Base["tone"]>`, and bound on the root component. One it sets
itself, or its root holds
(`ApiMember.held`), is boxed, `{ value }`, so a consumer's `undefined` wins, and one it only passes
on crosses in the root's reserved `ufPassed` record, never as `[tone]` (ADR-0130). A component that
exposes nothing declares `ufElement`, its root element, which a parent's ref reads through a
`computed` (`expose`, emulated). A context key is an `InjectionToken`, read once the inputs are set.
`<component is>` is an `@switch`, each `@case` over tags with only the attributes its tag takes
(ADR-0119). Inline content beside a host reads with a space in Chrome's accessible name (ADR-0056).

Styles: a styled component's `styleUrl` names its scoped sheet, with `ViewEncapsulation.None`, which
`ngtscVirtual` reads through the unplugin's `getSheet`; each root node binds the `[ufScope]`
directive to the host, which moves the styled parents' `data-uf-*` attributes off the host onto it,
though selectors still see the host between a parent and the root, so `child-root-scope` is
unsupported (UF4003, info); sheets load in render order, so `sheet-order` is unsupported (UF4002,
info). A `style` bound to a value is `[style]`, through `styleObject` where an object spread merges
it, and a class part that may be a collection goes through `classNames` (`class-binding`, emulated),
since `[class]` reads no nested array.

## Change what Angular emits

1. Edit `packages/target-angular/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/angular/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
