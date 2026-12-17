# @unframework.dev/target-react

The React 19 target of the Unframework compiler: one function component in TSX per source
component, written as a React developer would write it (plan §6):

- the type declarations the props use, copied as written (exported as in the source), then
  `export default function Badge({ label, tone = "info" }: BadgeProps)`, or
  `function Plain(props: PlainProps)` with `props.label` kept. A prop that no expression reads is
  left out with its default. A parameter nothing reads is `_props` (an object form's keeps a name
  that is `_` and more, and takes `_` before any other: `_props`, `__`). Unused bindings fail L5.

  A component whose root is an element or a component, and that keeps fallthrough on, also takes
  `className`, `style` and what else a consumer passes it: its props' rest (see Composition below).
  It then takes every prop it declares out of the rest, under a `_` name where nothing reads it
  (`title: _title`). One whose root is a `<component is>` over tags takes `className`, `style` and
  what every tag takes, typed as every tag's props with the listeners of whichever renders, and a
  consumer's ref through a callback (ADR-0119, ADR-0122).

- the types the source imports, by name, where the output reads them (ADR-0067): from a `.ts`
  module or a package as written, `import type { BadgeProps } from "./types"`, and from a
  child's output, `import Field, { type FieldProps } from "./Field"`. The output of the module's
  main component also writes the module's type exports in source order among its types (ADR-0068):
  `export type { Tone } from "./types"`, and an exported type no component reaches.
- a generic component as a generic function component (ADR-0068),
  `export default function List<T>({ items }: ListProps<T> & ListAttributes)`, its constraints and
  defaults as written. The events', models', slots' and handle's interfaces take the type parameters
  their members name, with those their constraints name (`ListSlots<T>`). Setup code a type
  parameter types stays inside the component. A form control's `v-model` of such a type casts the
  control's string to it (`event.target.value as T`, or `as typeof chosen` where the state's type is
  inferred).
- expressions as the source writes them, with a ref's value read as React's (`count.value` is
  `count`). Conditionals are ternary chains ending in `null` (never `&&`, which renders a `0`).
  Lists are `.map((item, index) => <li key={…}>…)`, with the index only when something reads it.
  A root fragment is `<>…</>`.
- React's prop names (`className`, `htmlFor`, `tabIndex`, `strokeWidth`) and its rules for
  form controls (a `<textarea>`'s text becomes its `defaultValue`). Every boolean attribute the
  IR holds is one of React's boolean props, written bare or bound as it is. The attributes
  `@types/react` types as numbers are written as numbers (`tabIndex={0}`).
- an SVG `<title>` of several parts as one string, ``<title>{`${label} icon`}</title>``, branches
  and all. React's server renderer writes a title whose children are an array as an empty one.

  A part that may be nullish is written `part ?? ""`, so it renders nothing, as on the other
  targets. That happens only where TypeScript reads its syntax as sometimes nullish.

  TS2869 and
  TS2871 reject the guard on `n + 1` and on `a ?? "x"`. They reject it on `a ?? null` too, whose
  nullish fallback becomes `""` instead (`a ?? ""`). A `string` or `number` prop that is never
  absent needs no guard.

- `className="a b"` for a static class. Any other class goes through `cx`, a helper shared in the
  tree's `_unframework/cx.ts` (`className={cx("badge", tone, { active })}`, ADR-0121). The
  `class-binding` capability is emulated.
- `style={{ color: "red", marginTop: gap }}`, typed `as CSSProperties` (a type import from `react`)
  when it sets a custom property. A style bound to a value goes through `styleObject`, a shared
  helper that splits a declaration list into an object as Vue does (`style={styleObject(look)}`).
  `cx` reads an array's entries, which only a class part that may be an array or an object holds
  (ADR-0065).
- a spread written out key by key (`title={attrs.title}`, through `?.` when the source may be
  absent), its `class` merged into the element's `cx`.

## The setup, events and listeners (M2)

The setup runs as React's hooks, in source order, after the props (`src/setup.ts`, with the
decisions recorded in ADR-0045 to ADR-0049):

| Source                                                                                                          | React output                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `const count = ref(initial)`                                                                                    | `const [count, setCount] = useState(initial)`, and `const countRef = useRef(count)` when client code writes it; no setter when nothing does                                                                                                                                                                                                                                                                                                                                                                                             |
| `count.value` in a template, a getter, an initial value                                                         | `count`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `count.value` in client code (handlers, functions, effects)                                                     | `countRef.current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `count.value += step`                                                                                           | `countRef.current += step; setCount(countRef.current);` (a block where it stood alone)                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `const total = computed(() => …)`                                                                               | `const total = useMemo(() => …, [every dependency])` where render code reads it (the template, a getter, a watch source, `watchEffect`), and `function currentTotal() {…}` over the mirrors where client code reads it                                                                                                                                                                                                                                                                                                                  |
| `const input = useTemplateRef<T>()`, `ref={input}`                                                              | `const input = useRef<T>(null)`, `ref={input}`, `input.current`; untyped, `T` is the element's interface (`HTMLInputElement`, `SVGCircleElement`); a `T` other than the element's interface (`HTMLElement` on a `<div>`) is set by a callback, `ref={(element) => { input.current = element; }}`                                                                                                                                                                                                                                        |
| `const id = useId()`                                                                                            | `` const id = `uf-id-${useId()}` ``                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `const label = …` reading component values                                                                      | `const [label] = useState(…)` (it evaluates once)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `const`/`function` capturing nothing                                                                            | module scope, as written                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `let timer: T`                                                                                                  | `const timer = useRef<T \| undefined>(undefined)`, `timer.current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `function save() {…}`                                                                                           | as written; with a `current<Name>` variant where a template calls it and client code reads otherwise                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| a function passed as a value (`addEventListener("keydown", onKey)`, a timer's callback)                         | `const [onKey] = useState(() => (event: KeyboardEvent) => {…})`: one function for the instance's life                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `watch(source, cb, options)`                                                                                    | a `previous<Source>` ref, `const on<Source>Change = useEffectEvent(cb)` with its parameters typed from the sources, and `useEffect` over the source values that calls it when one changed (`Object.is`), returning `onCleanup`'s callbacks; where a pre watcher writes state, a post watcher waits for the write to render (its state is a dependency, and so is a count of its waits, which it raises so that React commits again where the state ends where it was) and keeps its cleanups in a ref for its next call and the unmount |
| `watchEffect(effect)`                                                                                           | `useEffectEvent` taking the values it reads, and `useEffect` over them; a value only a function it calls reads is passed as `_name`; where a pre watcher writes state, it waits for the write to render, as a post watcher does, and calls back only with values its last call did not have                                                                                                                                                                                                                                             |
| `onMounted(cb)`, `onUnmounted(cb)`                                                                              | `const onMount = useEffectEvent(cb); useEffect(() => { onMount(); }, [])`; `useEffect(() => () => onUnmount(), [])`, after every other effect, so every watcher's cleanup runs before it                                                                                                                                                                                                                                                                                                                                                |
| `await nextTick()`                                                                                              | `await nextTick()`, from `const nextTick = useNextTick()` (shared helper, after the state the component's effects write, passed as `() => Object.is(resultsRef.current, results)`): its render has the priority of the code that calls it, so it resolves in the task of the click or key that wrote, once its effects ran and nothing they wrote waits to render (else it asks for a render of its own and looks again); when the component unmounts too                                                                               |
| `if (isDev) { … }`                                                                                              | `if (process.env.NODE_ENV !== "production") { … }`: at the top level, in the body, on every render (ADR-0117)                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `defineEmits<{ change: [value: number] }>()`                                                                    | `export interface CounterEvents { onChange?: (value: number) => void }`, the parameter typed `CounterProps & CounterEvents`, emitted events destructured                                                                                                                                                                                                                                                                                                                                                                                |
| `emit("change", v)`                                                                                             | `onChange?.(v)` (`props.onChange?.(v)` in the object form)                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| a prop or event read after `await`, in a timer, a cleanup, a function passed as a value or a native listener    | through a mirror synced in `useLayoutEffect`, as is the change callback of a model written there                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onKeydown={handle}`, `onClickCapture`                                                                          | `onKeyDown={handle}`, `onClickCapture` (React's names: `onDoubleClick` for `dblclick`)                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onClickOnce`                                                                                                   | a `useOnce()` guard first in the handler: once per element                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onWheelPassive`                                                                                                | `onWheel` (React's root listener is passive)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onChange` on a text field, a checkbox or a radio, `select`, `beforeinput`, `focusin`, a non-passive `wheel`, … | a native listener from the element's ref callback, declared once: `const [emailListeners] = useState(() => (element: Element \| null) => listen(element, "change", …))`, one `listen` call per event and phase (`listen` typed over `HTMLElementEventMap`); written in place only where a listener reads a list's row or a value its branch narrows                                                                                                                                                                                     |
| `onFocus` on an element with descendants                                                                        | `if (event.target !== event.currentTarget) return;` first                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onFocus`, `onBlur` beside a native `focusin`, `focusout` on its path                                           | native too, so `focus` runs before `focusin` as in the DOM                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| a handler's `(event: KeyboardEvent)`                                                                            | React's `KeyboardEvent` from `react`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

A write's mirror makes every read in client code see it at once, in the same function, another
listener of the same event, a called function or after an `await`, whatever React has rendered.
Render reads the state. A read a template's condition narrows for a handler written in its branch
(the analyzer's `template` paths) is the rendered value. TypeScript narrows it there as in the
source.

Every other read keeps its mirror or live getter, whatever condition is around it. A narrowed path
that React's spelling doesn't narrow (a live getter's call, a prop's mirror in a closure) is
asserted (`currentSelected()!.name`, `ownerRef.current!.name`). Writes React Compiler 1.0 can't
lower (`x ??= y`, an update of a variable a closure captures) are written out (`x = x ?? y`, and
`x += 1` where the update's value is dropped or `(x += 1) - 1` where it's used).

An item that reads a binding the source declares later (a call of a `function` declared further
down) follows that declaration, since React Compiler rejects the read before it. Effects keep their
source order, except for post watchers, `watchEffect` and `onMounted` where a pre watcher writes
state (after every pre watcher), and `onUnmounted` (last).

Listeners of one event on one element run in attribute order in one handler. Each one's code is
written out where it can stand among the others. An early return at its top level is written as the
negated condition around the rest (`if (tags.length !== 0) { … }`). One that's async or returns
early otherwise is a local function the handler calls
(`const clickListener = async () => {…}; void clickListener();`), so every listener after it
starts in the dispatch.

Local functions that refer to each other in a cycle (a listener that removes itself through the
helper it calls) are declared together in one `useState` initializer,
`const [{ close, onEscape }] = useState(() => { …; return { close, onEscape }; })`. React Compiler
rejects a read before its declaration, and no order of a cycle avoids one.

A conditional whose branches hold state a user can change (a control, a listener, a template ref)
and can render an element of one tag at their top (through fragments, nested conditionals and lists)
keys every branch. That way, React never reconciles one branch's element with another's.

A single
root element takes `key={0}`, and several roots or a list a keyed `<Fragment key={1}>`. A nested
conditional that is a branch's only root keys its own branches under that branch's key
(`key="1.0"`). Two keyed conditionals among one parent's children start their keys with their
position (`key="2-0"`).

Where the component's code holds what React Compiler 1.0 can't compile yet, the component opts out
of it: its body starts with a comment naming the shape and `"use no memo";`. What it can't
compile yet is its `Todo` and `Invariant` bail-outs (`src/bailouts.ts`). The bail-outs are a value
block or a `throw` inside a `try` block, `finally`, a default it can't reorder, a `for` head
without a declaration or a test, `for await`, BigInt, a computed key in a pattern, a type assertion
on an assignment's target, and a few more.

React prints an emit as an optional call (`onSaved?.(id)`), so an emit inside a `try` block is one.

The capabilities: `interactivity`, `event-capture`, `event-passive`, `conditional-event-control` and
`use-id` are native. `event-once` (`useOnce`), `event-semantics` (`listen`, `fromSelect`) and `next-tick`
(`useNextTick`) are emulated with shared helpers, `class-binding` with `cx` and `style-binding` with
`styleObject`.

Of composition's cells, `model-array` (`toggle`), `model-modifiers` (`modelText`) and
`reactive-context` (`refObject`) are emulated, and the others native. `useModelText` and
`useModelDraft` are shared, and `toggle` and `refObject`, short and in few files, stay inline. Of
the styles' cells, `child-root-scope` is emulated (`scopeAttributes`), and the others native.

Of M5's cells, `composable-effect-order` is unsupported (UF4005, info). A composable is a custom
hook, and its effects keep React's order, not the caller's (ADR-0069). `generic-components`,
`generic-slot-props` and `composables` are native.

`directive` is emulated (ADR-0099): an element's directive goes through a shared hook,
`useDirective`, called once per use at the component's top level, in a post-order of the elements.

The hook's ref callback records each element it receives, and its cleanup forgets that one. Its
layout effect runs `mounted`, `updated` when the value changes and `unmounted` on each element
apart, queued through `queueHook`, the module `useDirective`'s imports. That module runs them in
Vue's order. Its ref callback joins the element's own where it has one.

A directive whose value reads a list's row or a scoped fill's props calls `useElementDirective`
instead (ADR-0108). That hook's function makes the element's ref callback from its value as the row
renders, `ref={withTrace(item.label)}`, where the branches around the element still narrow it.

A
shared `mergeRefs` joins it with the element's other callbacks. The callback of the element's native
listeners is then written in place, so they're added again at each render. A `.uf.ts` module's
directive is the plain hooks, `vFocusTrap.ts`.

`transition` is emulated (ADR-0100): a `<Transition>` is a shared component, `Transition`, around
its child, whose branches each take a key. A change of key keeps the old element, as it last
rendered, beside the new one until its leave ends. It owns the classes in state and keeps the
child's own ref through `TransitionItem`, declared in its module. It renders no class on the server
or while the client hydrates, through `useSyncExternalStore`.

`teleport` is emulated (ADR-0098): a `<Teleport>` is `createPortal` from react-dom, through a shared
helper, `teleport`, once `useSyncExternalStore` says the component has mounted. That means neither
the server nor the hydrating client renders it. The output imports `react-dom`, React's renderer,
and a React package peers on it.

`async-setup` is emulated (ADR-0101): React has no async component, so the output holds three
functions (`src/async.ts`). A module-level `async function profileSetup({ id }: ProfileProps)` runs
the awaits in order and returns what the component reads, `{ user }`. It takes the props the awaits
read, with their defaults. An await nothing reads has no name.

The exported `Profile` starts it once, `const [setup] = useState(() => profileSetup(props))`. It
renders
`<Suspense fallback={<SetupPending setup={setup} onSettled={setSettled} />}><ProfileResolved {...props} setup={setup} settled={settled} /></Suspense>`,
so every prop reaches `ProfileResolved`: `className`, `style`, the slots, models, events, scope
attributes and the `ref` a handle goes to.

The resolved component is the component as it is without
awaits, its first statement `const { user } = use(setup);` (`use(props.setup)` in the object form).
Its `settled: _settled` keeps the flag out of the scope attributes' rest. A `"use no memo"` opt-out
applies to it alone.

`SetupPending`, a shared component, renders nothing. Its effect sets `settled` once the setup
settles. The boundary renders again at once, not after React's fallback throttle. Only a fallback
React commits runs it, so neither the server nor the hydrating client does.

The server's render
waits for the setup, and a hydrating boundary keeps the server's DOM until the setup resolves there.

A props update that reaches the component while it hydrates and its setup is pending makes React
render it on the client. The server's DOM goes, and it shows nothing until the setup resolves, with
no mismatch reported (the cell's note).

The shared helpers are separate modules in the tree's `_unframework/` (ADR-0121). They go through
`EmitContext.helper`, and `src/shared.ts` prints them: `cx.ts`, `styleObject.ts`, `listen.ts`,
`fromSelect.ts`, `useOnce.ts`, `useNextTick.ts`, `useModelText.ts`, `useModelDraft.ts`, `scopeAttributes.ts`,
`useDirective.ts`, `useElementDirective.ts`, `queueHook.ts`, `mergeRefs.ts`,
`SetupPending.ts`, `teleport.ts`, `subscribeNothing.ts` and `Transition.tsx`.

Each imports React by its own names, so its text depends only on the helper. A helper that calls
another imports it as its sibling (`./queueHook`). A component imports each without the extension,
`import { cx } from "./_unframework/cx"`. A context without `helper` gets every helper printed
inline after the component, as before.

Every name the output introduces (`cx`, `setCount`, `countRef`, `CounterEvents`, `listen`,
`CSSProperties`, `_props`) is claimed around the source's own names. That way, none captures
another. The target reports nothing. What React can't render as the other targets do is the
analyzer's to reject (ADR-0033).

## Composition (M3)

Each component is a separate file, `Field.tsx`, and its parent imports it as the source does
(`import Field from "./Field"`). A component that renders itself calls its own function.

The
components of one source import each shared helper under one name, since a source's outputs are
joined into one module where it's loaded (ADR-0053). That module writes their one import once. The
name is `cx`, or `cx as cx_1` where a component of the source declares `cx`.

A helper printed inline takes a separate name in each component (`toggle_1`). What composition adds
to a component's props is declared in generated interfaces beside its events', all exported
(`src/composition.ts` plans them, `src/compose.ts` prints the template's side, and ADR-0054 records
the mapping):

| Source                                                       | React output                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `defineSlots<{ default?(): Element; title?(): Element }>()`  | `children?: ReactNode`, `title?: ReactNode` in `<Name>Slots`; a scoped slot is a render prop, `renderItem?: (props: P) => ReactNode` (oxlint's `react/no-unstable-nested-components` exempts `render…` props)                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `{slots.title?.() ?? "Untitled"}`, `slots.title ? … : …`     | `{title ?? "Untitled"}`, `{renderItem?.({ item })}`; presence is `title != null`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| A consumer's fills                                           | the children, `title={<h2 />}`, `renderItem={({ item }) => …}`; a forwarded slot passes the component's own (`title={title}`), and a forwarded default slot is the children (`<Box>{children}</Box>`)                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `defineModel<number>("value", { default: 0 })`               | `value?` and `onValueChange?` in `<Name>Models`. A model nothing writes is its prop with its default; a written one keeps local state while unbound (`valueProp === undefined`), a write sets it and calls `onValueChange`, through a mirror                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `v-model:value={cups.value}`                                 | `value={cups} onValueChange={setCups}`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `v-model` on a control                                       | `value` with `onInput` on a text field, `value` or `checked` with `onChange` on any other control; a checkbox group through `toggle`, a `<select multiple>` from its `selectedOptions`; a number or range input, and `trim` and `number`, through the `useModelText` hook, spread on the field; a `lazy` field through `useModelDraft` and a native `change` listener                                                                                                                                                                                                                                                                                        |
| `class` and `style` on a component                           | `className?` and `style?` in `<Name>Attributes`, merged into the root: `className={cx("tag", className)}`, `style={{ color: "red", ...style }}` (the consumer's declarations win), or passed on to a root component                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Other attributes and DOM listeners on a component (ADR-0118) | `export type NameAttributes = Omit<ComponentPropsWithRef<"button">, "title" \| "children">`, the fallthrough element's props but the declared ones, or a root component's own, `ComponentPropsWithRef<typeof Base>`, but the props its element sets itself too; the root spreads the rest after its own attributes, `{...attributes}`, so the consumer's win; a parent writes them in React's spelling for that element (`tabIndex={0}`, `onKeyDown`); a listener of the root's own prop runs after the root's own, `onClick?.(event)`; one whose prop would not keep the DOM's semantics on that element (`change` on a text field, `focusin`, …) is UF1002 |
| `{...rest}` with `inheritAttrs: false`                       | the element spreads the rest after its own attributes, but the styled parents' scope attributes, which the root keeps: `{...restAttributes(attributes)}` beside `{...scopeAttributes(attributes)}`; the root takes the `ref`                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `<Control {...rest} />` with `inheritAttrs: false`           | the props' rest on a child component (ADR-0136): `className` and `style` merge into the root, and the child takes the rest, its `ref` included, `{...restAttributes(attributes)}`; `<Name>Attributes` is the child's own, `Omit<ComponentPropsWithRef<typeof Control>, …>`                                                                                                                                                                                                                                                                                                                                                                                   |
| `defineExpose({ focus })`, `ref={field}`                     | a `ref?: Ref<NameHandle>` prop, set with `useImperativeHandle`; the parent's ref is `useRef<T>(null)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `ref={field}` on a component that exposes nothing            | React 19's `ref` prop, which reaches the root element; where the root has a ref of its own, `const rootRef = useMemo(() => mergeRefs(input, ref), [input, ref])` sets both; with fallthrough off and no rest, the props take only it, `Pick<ComponentPropsWithRef<"input">, "ref">`, and the root takes it                                                                                                                                                                                                                                                                                                                                                   |
| `InjectionKey<T>`, `provide`, `inject`                       | `export const Key = createContext<T \| undefined>(undefined)` in the output of its module's main component, `<Key value={keyValue}>` around the template (a snapshot `useState`), `use(Key) ?? fallback`; a provided ref is `refObject(count)`, a `value` getter over the rendered state                                                                                                                                                                                                                                                                                                                                                                     |
| `<component is={…}>`                                         | `const Tag = …;` before the return, `<Tag>`; in a list, a branch or a scoped fill, an arrow called in place that declares it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

The `useModelText` hook keeps what the person typed in its own state, so a controlled field shows it
while the model holds the trimmed or cast value, as Vue's `vModelText` does. It writes on every
edit.

Other code can write the model back to the value it had, and no render brings a new value then. The
hook shows the model again in two ways:

- **The component's own `ref`:** it passes `owned: true`. The hook counts the field's write as the
  value it last showed, so the next render differs from it. That covers a listener around the field
  too (ADR-0154).
- **A `defineModel`:** `onInput` returns a function that takes the model and shows it. The field's
  handler calls it last, so the field shows what its own listeners left (ADR-0150). A parent may
  apply a change late, so the hook can't count the write there.

Every `lazy` field writes in a native `change` listener, before the field's own listener and those
around it, and Enter commits it (ADR-0149, ADR-0154). Its hook is `useModelDraft`: it holds what the
person types as a draft, and the listener clears the draft once it has written. So the field shows
what any listener wrote back.

React writes a `<select>` in `onChange`, which it runs at the app's root after every native listener.
So an element that listens to `change` around its controls does it twice: natively, but for a select,
and in `onChange`, for a select alone. `fromSelect` tells the two apart. A select that React didn't
render reaches neither (ADR-0154).

A `v-model`'s handler that shares a React prop with a listener of the element (a `<select>`'s
`onChange`, a field's `onBlur` and a text field's `onInput`) runs first in the listener's handler, as
Vue adds the model's listener first. The consumer's comes last. Every text field writes in `onInput`,
since React dispatches `onInput` before `onChange`: a write in `onChange` would come after every
`onInput` around the field.

A checkbox and a radio are controlled (`checked` with `onChange`). React's `onChange` there fires on
`click`, before the DOM's `input`. That means a listener of the control's `input` reads the model
the click wrote.

Vue's reads the value from before the click. A state or a model that a control's
`v-model` writes and client code reads has a mirror, so a listener beside the control or around it
reads the write. A state that a child's `v-model:<name>` writes has one too.

A written model's local state holds its value in an object, new on every write, so a write always
renders. A parent that holds its value resets the model's mirror. A required model is its prop.
ADR-0060 settles ADR-0058's open item.

react-dom writes a controlled checkbox's or radio's first `checked` state, and an option's
`selected`, as its attribute and never updates it. The live state still compares, so the parity
tests leave that attribute out on React only (rule 4e, in `@unframework.dev/testing`).

react-dom also fills a `<textarea>` as its default value, and that leaves the caret at the start.
That's why a bound `<textarea>`'s ref callback, declared once with `useState`, empties the field and
sets its text again, as Vue's `vModelText` does. The caret ends after the text, and no `select`
fires.

A template ref or native listeners on the element share the callback. Where the native
listeners' callback is written in place (it reads a list's row or a narrowed value), it would run at
every render, so the caret stays at the start.

## Scoped styles (M4)

A component that imports a stylesheet imports the sheet `compile()` scoped for it, after its other
imports: `import "./Badge.uf.tsx.css";` (ADR-0063). The shared JSX builder prints `data-uf-<id>=""`
on each element it renders, the parent's attribute on a child's tag, and the child's `-s` on the
content filled into a child whose sheet uses `:slotted()`, children and render props alike.

A component also takes the scope attributes of its styled parents. Each of its root nodes spreads
them: its root element, component or `<component is>`, or each branch of a root conditional that
renders one alone (`scopeRoots`, where Vue's fallthrough reaches). A root that spreads the rest of
its props passes them with it (ADR-0118).

Any other picks them out of the rest of its props pattern with the shared `scopeAttributes` helper
(`{...scopeAttributes(attributes)}`), or out of the props object in the object form. A component
without props takes one, typed `object`. The helper keeps only the `data-uf-*` keys, so no prop the
output leaves unread reaches the root.

## Composables (M5)

Each composable of a `.uf.ts` module is a separate module, `useToggle.ts`, holding a custom hook
(`src/composable.ts`, ADR-0069): `export function useToggle(initial: boolean)`, its parameters and
type parameters as written. Its setup is printed as a component's is (`src/setup.ts`), since a hook
runs at every render of its caller, as a component's body does. What it returns goes to its caller,
so the hook prints it as client code would need it:

- A returned state keeps its mirror, `onRef`, and comes with a live reader,
  `const [currentOn] = useState(() => () => onRef.current)`.
- A returned derived value is a `useMemo`, and its live getter reads through the mirrors, one
  function for the hook's life: `const [currentTotal] = useState(() => () => priceRef.current() * quantityRef.current())`.
- A returned function is stable, `const [toggle] = useState(() => () => {…})`, as a function
  passed as a value is, and reads what changes through mirrors. One that render code calls too
  is returned as its stable client variant, `double: currentDouble`.
- A getter or a callback argument is read as a prop is: as passed in render code and in an
  effect event, and through a mirror synced in `useLayoutEffect` in deferred code
  (`onLimitRef.current(countRef.current)`). A value argument is read as passed, so a stable
  function keeps the value of the first render.
- A setup constant evaluates once, as `useState`'s initial value. React calls that value when it's a
  function. So a constant that holds a getter or a callback argument, `const read = price`, is
  UF1002: call the argument, or pass it on, where it's used.

It returns `{ on, currentOn, toggle, close }`. Each state's or derived value's reader follows its
member, named `currentX`, or the first free `currentX_1`, `currentX_2`… where that names another
member or an earlier reader. `liveReaderNames` applies that rule to the composable's API alone, so a
caller names the readers as the hook does.

A component calls the hook where the source calls the composable, `const { on, toggle } =
useToggle(false)`, imported from its output beside the `.uf.ts`, `import { useToggle } from
"./useToggle"`:

- Render code reads a returned ref or derived value as its render value, `on`, and client code
  through its live reader, `currentOn()`. That way, a read right after a call of the composable's
  function sees its write (`semantics/composable-read-after-write`). A returned function or constant
  is read as it is, one for the hook's life.
- The call destructures what the output reads, and nothing else. An unread member would fail L5. A
  renamed member keeps its local, `{ matches: wide, currentMatches: currentWide }`. A call whose
  result the output never reads is a bare call. It still runs the hook.
- A value argument is passed as written, and the hook reads it once. A getter is a function of what
  the caller renders, `() => quantity`, and the hook calls it in render. It's a new one each render,
  so the hook's memos over it run again. With React Compiler, which memoizes it, that happens only
  when what it reads changes. A callback is client code,
  `(reached) => { …; onLimit?.(reached); }`, and the hook calls it through its mirror of the last
  render's.
- A composable's ref or computed value takes its kinds from the type its API writes, as written or
  as the analyzer infers it from the value. That means a read a condition narrows in client code is
  asserted, `currentUser()!.name`, as a component's own computed value's is.

## Shared modules

A component or a hook reads a module's values as the source does (`src/modules.ts`, ADR-0070): its
output imports the values of a relative `.ts` module from its copy beside the outputs,
`import { formatPrice } from "./format"`. It declares the module's top-level constants it reaches,
and those they read, at module scope, as written and in source order, a constant a copied type reads
only through `typeof` included, in the owner's code, its types and the type declarations it copies.
The types those constants name come with them: the module's declarations, copied, and its type
imports.

The output keeps the source's module and function scopes, so every name keeps its meaning. The
target claims its own names past the module's, and a setup value named like one of them is never
hoisted beside it.

## Toolchain

The tests and tooling build, check and run React output through three entries:

- `@unframework.dev/target-react/toolchain` (Node): the Vite configuration of browser and SSR
  projects (`@vitejs/plugin-react`), the framework compile check, the type check and the lint. The
  compile check (L3) is React Compiler 1.0 on Babel 7, where a bailout is a warning. The type check
  (L4) is one TypeScript 7 run over all files, against `tests/toolchains/react/tsconfig.json`. The
  lint (L5) is oxlint with the shared baseline and its React rules,
  `tests/toolchains/react/output.oxlintrc.json`.

  In L3, a function that opts out with `"use no memo"` passes only where React Compiler still finds
  what it can't compile there, a `Todo` or an `Invariant`. An opt-out it would compile is a warning,
  `react-compiler/needless-opt-out`.

  A file in which nothing compiled is a warning too, except a
  `.ts` module that declares no hook. That's a shared module with nothing to compile (ADR-0070). A
  `.ts` module parses without JSX.

- `@unframework.dev/target-react/toolchain/client` (browser): mounts with `createRoot` inside
  `act`, rerenders with new props through `root.render`, passes the test's listeners as event
  props (`onChange` for `change`), and runs a user's action inside `act`, with
  `IS_REACT_ACT_ENVIRONMENT` set only during its own `act` calls.
- `@unframework.dev/target-react/toolchain/hydrate` (browser, L12, ADR-0095): hydrates with
  `hydrateRoot` inside `act`, and reports a mismatch from `onRecoverableError` and from React's
  console line for an attribute. `renderForHydration` renders the component as the root of the
  server's tree, with no `<html>` shell, so `useId` makes the ids `hydrateRoot` does.
- `@unframework.dev/target-react/toolchain/server` (Node): renders with `prerender` and returns
  the component's HTML only.

`test/toolchain.test.ts` pins each shape the opt-out covers. React Compiler bails out on it without
the directive, and it passes L3 with it. Its neighbors, which it compiles, get none.

`test/events.test.ts` checks the event table against react-dom's registrations and `@types/react`'s
props. `test/setup.test.ts` pins the setup, events and listeners as the target writes them.
`test/lint-probes.ts` (`M2_SHAPES`) holds the same shapes, and L3, L4 and L5 must accept them.
`test/behaviour.browser.test.ts` runs them in Chromium (StrictMode, at the root, included).

`test/toolchain.test.ts` also type-checks `listen` over every event the target may listen to
natively, and a `ref` of each element's interface (`src/elements.ts`, the authoring types'
`DomElementFor` over lib.dom) on every element of the vocabulary. `test/attributes.test.ts` checks
the attribute spellings and values against `@types/react` for every attribute the IR can hold. The
names its types lack are the IR's `UNDECLARED_ATTRIBUTES`, which the analyzer rejects. The test pins
the one gap left: SVG's `<title>`, which React types as HTML's.

`test/composable.test.ts` compiles every source of the composable and shared-module cases
(`COMPOSABLE_CASES` in `../codegen/test/composable-cases.ts`: `cases/composables/`, `cases/modules/`
and the three `semantics/composable-*` cases) through `compile()`. It runs L3, L4 and L5 on each
case's outputs, its components, hooks and copied `.ts` modules, with the shapes above.
