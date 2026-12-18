# The React target

What to watch for when you change `packages/target-react`, the React target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

The body re-runs on every render, but the source's setup runs once (R1): a setup `const` that reads
the component is a `useState` snapshot, client code reads and writes written state through mirror
refs, deferred code reads props, and calls events and models' change callbacks, through mirrors
synced in `useLayoutEffect`, a function passed as a value is `useState(() => fn)`, and watchers are
effects running effect events, the post ones and `watchEffect` gated until what pre watchers wrote
has rendered. React prop names (`className`,
`onKeyDown`). Where its synthetic events differ from the DOM's, it listens natively
(`event-semantics`, emulated by `listen`), and an element around a `<select>` hears the select's
`change` in its `onChange`, which `fromSelect` guards, since React writes that model after every
native listener (ADR-0155); `once` and `nextTick` are emulated too (`useOnce`,
`useNextTick`), and `class-binding` (`cx`). Branches that can render one tag at their top are keyed.
Where React Compiler cannot compile the output, the component opts out with `"use no memo"`.

Composition: slots are props (`children`, `title`, `render<Slot>` for a scoped one, `renderDefault`
for a scoped default slot); a model is `value` and `onValueChange`, with local state while `value
=== undefined`, and a checkbox's or a radio's `v-model` is controlled `checked` with `onChange`, so
a listener of the control's `input` reads the model the click wrote (outside the contract: a native
cell takes no note, so ADR-0060 and the targets page declare this `onChange` write and the `input`
order, with react-dom's stale `checked`), and a bound `<textarea>`'s ref callback puts the caret
after its text on mount, unless its native listeners read a list row or a narrowed value (ADR-0060);
modifiers and number inputs go through the `useModelText` hook, which takes `owned: true` for a `ref`
the component's own code writes, and whose handler ends by showing a `defineModel` again (ADR-0150,
ADR-0155); a `lazy` field writes first in its native `change` listener, with `useModelDraft`
(ADR-0149, ADR-0155); every text field writes in `onInput`, before its own listener, the consumer's
and those around it (ADR-0155); every component with an element or component root takes `className`, `style` and the rest of what its consumer passes, typed
as the root element's props but the declared ones (`type
<Name>Attributes = Omit<ComponentPropsWithRef<"button">, "title" | "children">`), or through a root
component as that component's props but the ones it sets (`ComponentPropsWithRef<typeof Base>`),
which keep the props, models and events it passes on to that component's declarations, a consumer's
listener of one it listens to itself called after its own (ADR-0130): the class and style merge into
the root (`cx`, the consumer's style spread last), and the root spreads the rest after its own
attributes, so the consumer's win, the styled parents' scope attributes with them (ADR-0118). A
`<component is>` over tags as the root takes `className`, `style` and what every tag takes, spread
on whichever tag renders and typed as every tag's props with the listeners of
`DOMAttributes<HTMLAnchorElement | HTMLButtonElement>`, and a consumer's ref through `mergeRefs`
(ADR-0119, ADR-0122). A consumer's listener of a prop the root listens to runs after the root's own,
which takes React's event type of that prop, and one whose React prop would not keep the DOM's
semantics on that element is UF1002, but for a `change` on a checkbox or a radio that a ref on the
component holds: the parent adds it natively through a `ref` callback it passes the component
(ADR-0138). A root that spreads no rest (a conditional, a `<component is>`,
or the root beside a `...rest` element) picks the scope attributes out of the props
(`child-root-scope`, emulated by `scopeAttributes`), and the rest's element spreads
`restAttributes`; expose is `useImperativeHandle` on a `ref` prop, and a ref on a component that
exposes nothing is React 19's `ref` prop on the root element, joined with the root's own ref through
an inline `mergeRefs`; keys are contexts declared by their module's main component and read with
`use`, and a provided ref is a `refObject` made again each render, so deferred code reads the last
render's value.

Styles: the output imports its sheet, `import "./Card.uf.tsx.css"`, after its other imports. A
`style` bound to a value, or a spread's `style`, goes through `styleObject` (`style-binding`,
emulated), `cx` reads an array's entries where a class part may be a collection, and a
vendor-prefixed key is `WebkitX`.

## Change what React emits

1. Edit `packages/target-react/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/react/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
