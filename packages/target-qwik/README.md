# @unframework.dev/target-qwik

The Qwik 2 target of the Unframework compiler (experimental until Qwik 2.0.0 ships, ADR-0094): one
`component$` in TSX per source component, written as a Qwik developer would write it (ADR-0034
to ADR-0040).

```tsx
import { component$ } from "@qwik.dev/core";

export interface BadgeProps {
	label: string;
	tone?: "info" | "warn";
}

export default component$<BadgeProps>(({ label, tone = "info" }) => {
	return <p class={["badge", tone]}>{label}</p>;
});
```

- The type declarations the props use, copied as written (exported as in the source), then
  `component$<Props>` with the source's destructuring and defaults, in the source's order, or
  `(props) => …` with `props.label` kept. A prop that no expression reads is left out with its
  default, and so is the parameter when nothing reads it (`component$<Props>(() => …)`): unused
  bindings fail L5. Qwik's optimizer turns the destructuring into reactive reads and a default into
  `??`. The analyzer allows that only where the prop can't be `null` (ADR-0034).
- The source's `import type` names the output reads, by name (ADR-0067): from a `.ts` module or a
  package as written, `import type { BadgeProps } from "./types"`, and from a child's output,
  `import Field, { type FieldProps } from "./Field"`.

  The output of the module's main component also writes the module's other type exports, among the
  copied types in source order (ADR-0068). They're an exported type no component reaches and a
  re-export (`export type { Tone } from "./types"`). The interfaces the output declares take another
  name where the source's types take theirs (`CardEvents_1`).

- A generic component is a generic arrow in `component$`, and its parameter carries the props type:
  `component$(<T,>({ items }: ListProps<T>) => …)`. TypeScript makes the component it returns
  generic too, so a consumer's JSX infers `T` from the props it passes, with no cast (ADR-0068). The
  arrow takes `_props` where it reads no prop.
  - The interfaces the output declares for its events, models and slots take the type parameters
    their members read (`PickerSlots<T>`). A scoped slot's fill is typed with the consumer's `T`.
  - A setup constant that names a type parameter stays in the arrow, where `T` is in scope. A
    function whose parameters' types name every `T` it reads moves to module scope with its own
    (`function label<T>(item: T)`), and each call infers `T`. Any other function stays in the arrow:
    one that names a `T` no call could infer (`function blank(): T[]`), one that reads such a
    constant, and one that calls either. A getter's `$` scope can't call a function in the arrow, so
    a getter that calls one declares it inside the getter: `useComputed$(() => { function blank():
    T[] { … } return blank().length; })`.
  - A form control bound to a model or a state of `T` writes its value as `T`
    (`element.value as T`).
- The export shape follows the source: a default export, a same-named `export const`, or an
  export list for aliases and several exports of one component.
- Expressions exactly as the source writes them. Conditionals are ternary chains ending in `null`
  (never `&&`, which renders a `0`). Lists are `.map((item, index) => <li key={…}>…)`, with the
  index only when something reads it. A root fragment is `<>…</>`.
- Attributes on HTML elements take the names Qwik's JSX types declare (`tabindex` to `tabIndex`,
  `readonly` to `readOnly`, `autocorrect` to `autoCorrect`). SVG and MathML keep their
  case-sensitive names.

  Static values take the types Qwik declares: numbers for what React or Qwik types as a number
  (`tabIndex={0}`, `colSpan={2}`) and booleans for `spellcheck` and `draggable` (`{false}`). HTML's
  boolean attributes are bare.

  An attribute Qwik's types declare under no name on that element
  (`<input form>`, `<input list>`, `enterkeyhint` but on inputs, `<dialog closedby>`) is an object
  spread, `{...{ list: "colours" }}`. TypeScript leaves its keys unchecked. A static
  `contenteditable` that `contentEditable` doesn't take (`"plaintext-only"`) is an object spread
  too.

- An SVG `<title>` with one child that types as `string | undefined`: Qwik types `<title>`'s
  children as a string, in SVG as in HTML. That means several parts, a number, `null` or JSX fail
  L4, though Qwik renders them. A text, or a value that's a string or `undefined` (`{label}`,
  `{note}`, `{label.toUpperCase()}`), stays as written.

  Several parts become one template literal, ``<title>{`${label} icon`}</title>``. A conditional
  alone becomes a ternary chain of strings ending in `undefined` (`{paused ? "Paused" : `Sending
  ${name}`}`). Any other value alone becomes a string: `{n ?? ""}` for a prop that may be `null`,
  ``{`${count}`}`` for a number.

  A part that may be nullish is written `part ?? ""`, so it renders nothing, as on the other
  targets. That happens only where TypeScript reads its syntax as sometimes nullish.

  TS2869 and
  TS2871 reject the guard on `n + 1` and on `a ?? "x"`. They reject it on `a ?? null` too, whose
  nullish fallback becomes `""` instead. A prop whose declared type is never nullish needs no guard.

- An `<option>`'s text, by the same rule: Qwik types its `children` as a string too, so
  `<option>{n}</option>` becomes ``<option>{`${n}`}</option>`` and `<option>Size {label}</option>`
  becomes ``<option>{`Size ${label}`}</option>``.
- `class` in Qwik's own forms, with no helper: a lone dynamic part as is (`class={tone}`), toggles
  alone as one object (`class={{ active, "is-busy": busy }}`), anything else as an array
  (`class={["badge", tone, { active }]}`). A toggle whose condition may be an array or an object, or
  whose type the target can't see (a loop item's member), is written `Boolean(…)`. Qwik's types take
  only primitives there.
- `style={{ color: "red", marginTop: gap, "--gap": size }}`: camelCase keys, and custom properties
  as written. Qwik writes the camelCase keys in kebab case.
- A spread written out key by key (`title={attrs.title}`, through `?.` when the source may be
  absent), its `class` merged into the element's `class`: Qwik's own spread would let the later
  `class` win (ADR-0039).

`component$` and every Qwik import take a free name when the source uses theirs. The target reports
nothing. What Qwik can't render as the other targets do is the analyzer's to reject, or a capability
cell's to declare (ADR-0033).

## The setup, events and listeners (M2)

The setup becomes Qwik's hooks and `$` scopes, in source order (`src/plan.ts`, `src/setup.ts`,
`src/listeners.ts`). ADR-0045 to ADR-0049 record the decisions.

A `$` scope (a handler, a task, a `useComputed$` getter) captures only serializable values, never a
plain function (optimizer C02). It captures what it reads when it's created. That's why what
captures nothing of the component moves to module scope, and a function client code calls is a `$()`
QRL whose calls are awaited. For the same reason, a statement comes after the statements of what it
captures (client code may read a binding declared after it).

| Source                                                      | Qwik output                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `const count = ref(initial)`, `ref<T>()`                    | `const count = useSignal(initial)`, `useSignal<T>()`; `count.value` read and written as written                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `const total = computed(() => …)`                           | `const total = useComputed$(() => …)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `let timer: T`                                              | `const timer = useSignal<T>()`, `timer.value`: a plain `let` would be copied into each `$` scope that captures it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `const input = useTemplateRef<T>()`, `ref={input}`          | `const input = useSignal<T>()`, `ref={input}`; read through the `rendered()` helper where the element is in a conditional (Qwik keeps a removed element in its ref), and as `input.value ?? null` where the source uses the value whole (stores, passes, returns or compares it): an empty template ref is `null`, as the source types it, where Qwik's signal holds `undefined`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `const id = useId()`                                        | `const id = "uf-id-" + useId()` (`qwik/use-method-usage` refuses a hook in a template literal)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `const` and `function` capturing nothing                    | module scope, as written                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `const label = …` reading a prop, a state or a derived      | `const label = useConstant(() => …)` (it evaluates once); any other `const` as written                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `const user = await loadUser(id)`                           | `const userLoad = useComputed$(() => untrack(() => loadUser(id)));` and `const user = userLoad.value;` (ADR-0101): reading `.value` while pending throws the promise, and Qwik runs the body again once it settles; `untrack` only where the value reads a prop                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `function save() {…}` called by client code                 | `const save = $(() => {…})`; a call that is a statement of its own, or whose value is used as a plain value, `await save()`, which makes its caller async; a call of a function that returns a promise (`async`, or `return new Promise(…)`) is the QRL's promise, awaited only where the source awaits it (`ask().then(…)`, `const pending = ask()`, `void save()`): once its code has loaded, a QRL's call runs the function's synchronous part before the caller goes on (a listener's first run is declared, ADR-0050)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| a call in a listener another listener follows, or in a task | the function's statements in place (`src/inline.ts`) where the call is a statement of its own and the function is not async and never returns, each parameter the argument or a `const` (a `let` where the body assigns it); else the call stays: of the QRL where the function returns a promise, else of the function declared in the caller as the source declares it (no QRL, so the code runs at once, in order); a type predicate's or an assertion function's call so anywhere, which keeps its narrowing (TS2776); an async listener body another listener follows goes on by itself, `void (async () => {…})()`, and an expression body whose value is a call is a statement                                                                                                                                                                                                                                                                                                                                                                    |
| a function render calls                                     | a plain function, and `const saveQrl = $(…)` for client code when it calls it too                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `defineEmits<{ change: [value: number] }>()`                | `export interface CounterEvents { onChange$?: QRL<(value: number) => void> }`, the props typed `CounterProps & CounterEvents`, emitted events destructured                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `emit("change", v)`                                         | `onChange$?.(v)` (`props.onChange$?.(v)` in the object form), not awaited: a listener may run later                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `watch(source, cb, options)`                                | `useTask$(…, { deferUpdates: false })` tracking the source, the previous value in `previous<Source>` (a signal), the callback only when a source changed by `Object.is`; an array source a mutable tuple (`[typeof a.value, typeof b.value]`); a getter that is more than one read through `useComputed$`; `flush: "post"` in `useVisibleTask$`; an async callback goes on by itself, `void (async () => {…})()`: Qwik runs a task again only once its last run has settled                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onCleanup` in a watcher                                    | a `noSerialize` list the next callback runs first, and a visible task's `cleanup` on unmount: Qwik's own task `cleanup` also runs on a rerun that finds the source unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `watchEffect(effect)`                                       | `useVisibleTask$` that tracks each prop, state and derived value it reads, and runs the body only when one changed by `Object.is` (Qwik's 2.0 betas could run a visible task twice for one change, ADR-0094); `onCleanup` callbacks in a list it empties before it runs again and at unmount; an async body goes on by itself                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onMounted(cb)`, `onUnmounted(cb)`                          | `useVisibleTask$(cb, { strategy: "document-ready" })`; `useVisibleTask$(({ cleanup }) => { cleanup(cb); }, …)`, after every other task, so every cleanup runs before it; tasks keep their source order (a declaration they read that the source writes later moves up)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `await nextTick()`                                          | `await nextTick()`, a shared helper that waits a task: Qwik renders the writes before it in a microtask                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `if (isDev) { … }`                                          | `if (isDev) { … }`, `isDev` from `@qwik.dev/core/build`, in `untrack` at the top level where it reads a prop or state (ADR-0117)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onClick={save}`, `onKeydown={(event) => …}`                | `onClick$={save}`, `onKeyDown$={(event) => …}`: Qwik's names, by a total table over the event vocabulary (`src/events.ts`); a module-level function as `$(save)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `event.preventDefault()`, `event.stopPropagation()`         | at the top of a template listener (its leading statements: controls, an `if` on a test of the event around one control or one call, guard clauses on the event, calls of functions that make controls, read through `void`, `&&`, `\|\|` and `?:`; codegen's `controls.ts`): on every event, the element's `preventdefault:<event>` / `stoppropagation:<event>`, which Qwik's loader applies as it dispatches, beside a `sync$` that makes the same control where nothing else is left of the listeners (the loader listens only to events some element has a handler of); under a test of the event (a guard clause's, negated, or a call's), in one `sync$` handler before the `$` one on the element, `onKeyDown$={[sync$(…), $(…)]}`, reading `event.currentTarget` as Qwik's element argument; anywhere else `conditional-event-control`. A local function nothing is left of once its controls move out (`const cancel = (event: Event) => event.preventDefault();`) goes, with the statements that only call it, under a test of the event or not |
| `event.currentTarget`                                       | the element Qwik passes as a handler's second argument (`(_, element) =>`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| several listeners of one event on one element               | one `$` handler that runs them in attribute order, each `once` guard inline                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| a function client code hands to `addEventListener`          | its QRL (or the module-level function, where it captures nothing), one for the instance's life, `useConstant(() => $(…))`, so that the listener one handler adds is the one another removes (Qwik creates a component's QRLs again each time it renders it); two such functions that reference each other read each other from a holder the component declares first; one that makes a control and reads the component's state, handed or called outside a template listener, is `conditional-event-control`: the DOM calls the QRL, which runs once its code has loaded                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `onClickCapture`                                            | `capture:click`; where an element of the component listens to the event in both phases, `window:onClick$` guarded by `element.contains(event.target)`, for every capture listener of that event, whose controls are then `conditional-event-control`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onWheelPassive`                                            | `passive:wheel`; non-passive (its `preventDefault()` left out) where the component also listens to the event otherwise: Qwik's loader runs passive and other handlers in two passes over the path                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onClickOnce`                                               | a module-level `WeakSet` per listener, checked first in its handler, which also takes the element's `preventdefault:`/`stoppropagation:` off after its first run, unless another listener of the element still needs it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

Capabilities: every cell is native but these. `event-once` is emulated with the `WeakSet` guard, and
`style-binding` with `styleObject`, for a style bound to a value that a merge spreads (ADR-0065).

Composition's `named-slot` and `scoped-slot` are emulated with the QRL render prop `<slot>$`, or
`<slot>Slot$` or `slot<Slot>$` where an app's Qwik build would strip `<slot>$` (ADR-0158), its
`model-array` with `toggle` and `selectedValues`, its `model-modifiers` with `modelText`, and its
`expose` with `exposeRef`. Its `default-slot-presence` is native: a tested default slot is
`default$` (ADR-0144). `next-tick` is emulated with the `nextTick` helper.

`conditional-event-control` is unsupported, an error. It covers a control anywhere but at the top of
a template listener, after a test that reads what a control changes (`event.defaultPrevented`). It
covers a `once` listener's control under a condition or on an element listening to the event in both
phases, and a capture listener's control that runs from the window, which no `sync$` can run. It
covers a control in a local function that reads the component's state and that client code hands to
`addEventListener` or calls outside a template listener.

`late-prop` is unsupported, a warning. Qwik 2.0.0-rc.5's props proxy subscribes a `useComputed$` or
a task only to the keys the props hold. So a derived value or a watcher misses an optional prop a
parent's spread adds after the mount. `test/behaviour.browser.test.ts` pins it.

`child-root-scope` is emulated with `scopeAttributes` (Scoped styles below). `sheet-order` is
unsupported (for information, UF4002): sheets load in render order.

`directive` is emulated (ADR-0099). A `ref` function adds each element one use renders to a signal
of them (`collectElement`), and fills the element's template ref too.

A `document-ready` visible
task per directive tracks the elements and the value, and calls an inline `runDirective` for each.
That function watches the element come into the document and leave it with a `MutationObserver`,
since a slot may project it after Qwik sets the ref. It queues the hooks in Vue's order through the
shared `queueHook`.

An element whose directive reads a list's row or a scoped fill's props is listed with the values it
reads instead (ADR-0108). Its `ref` is `collectValues(list, [item.label])`, and the call's arguments
are read as the row renders. Each task runs each element with its own value. A `.uf.ts` module's
directive is the plain hooks, `vFocusTrap.ts`.

`transition` is emulated (ADR-0100): a signal lists the branches a `<Transition>` renders, starting
at the condition's value, so the server renders the settled child. A `document-ready` visible task
that tracks the branch shown runs the old element's leave and drops its branch at the leave's end,
unless it's shown again first, which stops the leave. The task adds the new one, marked as entering.
Its ref, `transition`, runs its enter as Qwik creates it, after the element's own ref.

A mark no element took within two frames goes, since a condition around the transition hides it.
That means an element that condition shows again enters only with `appear`.

The shared helpers are separate modules in the tree's `_unframework/` (ADR-0121). They go through
`EmitContext.helper`, and `src/shared.ts` prints them: `scopeAttributes.ts`, `styleObject.ts`,
`nextTick.ts`, `modelText.ts`, `modelCopies.ts`, `showModel.ts`, `passModel.ts`, `queueHook.ts`, `teleport.ts` and `transition.ts`, which holds
`transition`, `runTransition`, `stopTransition` and the `TransitionState` type. Each imports Qwik by
its own names, so its text depends only on the helper. `modelCopies.ts` and `showModel.ts` also import
`modelText` as their sibling (`./modelText`).

The element-keyed state of the transition and
the teleport, `transitionStops` and `teleported`, stays the module's own, since each element takes
entries from one component only.

A component imports the names it uses without the extension, `import { nextTick } from
"./_unframework/nextTick"`. Qwik's optimizer imports a helper that a `$()` closure calls into that
closure's segment. The components of one source import each under one name, `nextTick`, or `nextTick
as nextTick_1` where one of them declares `nextTick`, since a source's outputs are joined into one
module where it's loaded (ADR-0053).

The directive runner and the `once` guards keep their own state (R2), and `exposeRef`, `toggle`,
`selectedValues` and `rendered` are short and rare (R4). So they stay inline, as does
`restAttributes`. A context without `helper` gets every helper printed inline after the component,
as before.

What stops a running phase is in a module-level `WeakMap`, since Qwik serializes the transition's state.

`teleport` is emulated (ADR-0098). The element renders once a visible task says the component has
mounted, after the empty text of `{""}` in a fragment. A ref, `teleport`, moves it into `to` and
makes it stand in for its Qwik container there. The ref removes it once the element that held it
leaves the document.

`async-setup` is native (ADR-0101). Each await is an async `useComputed$` the body reads in its own
statement. The optimizer renames the binding of `useComputed$(…).value` written in one statement to
`computed$`. Two of them that a later `$` scope captures declare `computed$` twice, a module that
fails to import with nothing at L3 to see it.

The awaits open the body, so every hook after them runs once the values are set. An await never
moves to module scope, where it would be one promise for every instance.

An awaited value that a `$`
scope captures must be serializable, as any setup value must. A resumed component runs no setup
again. The unsupported `hydration` cell covers that.

## Composition (M3)

Composition follows ADR-0053 to ADR-0055 (`src/composition.ts`, `src/index.ts`).

| Source                                             | Qwik output                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import Field from "./Field.uf.tsx"`               | `import Field from "./Field"`: each component is its own `<Name>.tsx`, a local one exported by name; a key is imported from its module's main component                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| A component that renders itself                    | a named `const Countdown = component$(…)`, exported after it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onClear={clear}` on a component                   | `onClear$={clear}`, the setup function a QRL; an arrow written in place is one the optimizer makes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `{slots.default?.()}`, with a fallback             | `<Slot />`, `<Slot>{fallback}</Slot>`; the consumer's children are projected. A fallback that reads a value takes it as a parameter, `<Slot>{((user) => user.name)(user)}</Slot>` (ADR-0131). A default slot that is `repeated` or `inFill` is the render prop `default$` instead, which a consumer fills `default$={() => …}` (ADR-0128)                                                                                                                                                                                                                                                                                                                             |
| Any other slot, `{slots.item?.({ item })}`         | a QRL render prop declared in `<Name>Slots`, `item$?: QRL<(props: …) => JSXOutput>`, rendered `{item$?.({ item })}`, with a fallback `{item$?.() ?? fallback}`, tested `item$`; a consumer fills it `item$={({ item }) => …}`. A slot whose `<slot>$` an app's build strips is `<slot>Slot$`, like `actionSlot$`, or `slot<Slot>$`, like `slotRoute$`, and two slots that would share one is UF1002 (ADR-0158)                                                                                                                                                                                                                                                        |
| `slots.default` as a condition, or forwarded       | `default$ ? … : …`, and a forward passes `default$` on (ADR-0144)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `defineModel("value", { default: 0 })`             | `value` and `onValueChange$` in `<Name>Models`; `const value = useComputed$(…)` of the prop, or of `valueLocal` while it is `undefined`; a write calls the `$()` setter `setValue`, which writes the local and awaits the callback                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `v-model:value={cups.value}` on a component        | `value={cups.value} onValueChange$={(value) => (cups.value = value)}`, or the parent's own model's setter                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `v-model` on a form control                        | the state read in render through a local (`const currentName = name.value;`), so Qwik sets the property, never the attribute (ADR-0058), and as `currentName ?? ""` on a text field whose model may be `null` or `undefined`, since Qwik leaves the field's text for either; `onInput$`, or `onChange$` for a lazy field, a checkbox, a radio or a select, first in the element's own prop of that event when it listens to it too                                                                                                                                                                                                                                    |
| `v-model` modifiers, a number or range input       | the shared `modelText`: `read` casts and trims as Vue's `vModelText`, and `shown` keeps the person's own text while it reads as the value, through a ref to the control; `read` marks a lazy field committed until its next `input`, so `shown` keeps its text only while it is a draft (ADR-0150), and `shown` is `undefined` where the text to keep reads as `""`, so Qwik leaves a half-typed `-` alone (ADR-0152); a slider's value prints after its bound `min`, `max` or `step` (ADR-0170), and after the props' rest where it spreads it, `value={attributes.value ?? modelText.shown(…)}`, or the model alone where the component declares `value` (ADR-0172) |
| Such a field in a list, or in a `repeated` slot    | `ref={(element) => modelCopies.show(nameCopies, element, currentName)}` and `value={modelCopies.shown(nameCopies, currentName, …)}`, with the copies in a `useConstant` set no render follows: the focused copy keeps its own text, every other one shows the model, and the same `ref` fills the field's own template ref (ADR-0154)                                                                                                                                                                                                                                                                                                                                 |
| Checkboxes into an array, `<select multiple>`      | the inline `toggle`, `selectedValues`; every select's options are `selected` where the model holds their value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| A model the component's code can write back        | on a control, a signal (`nameControl`) that the handler sets to the element before it writes, and a `useTask$` that tracks the model and calls the shared `showModel`; on a component, a signal (`nameWritten`) that the shared `passModel` sets to what the child wrote for one render, before the model again (ADR-0153)                                                                                                                                                                                                                                                                                                                                            |
| A consumer's `class` and `style`                   | `class` and `style` props, merged after the own of the element that spreads the props' rest (`class={["tag", className]}`, `style={{ …, ...style }}`), or of a root `<component is>` over tags, into each branch of its listener form, which takes them alone (ADR-0119)                                                                                                                                                                                                                                                                                                                                                                                              |
| Other attributes and DOM listeners                 | the props' rest, `...attributes`, which the root element or root component spreads last, but for a slider's `value` (ADR-0172), so the consumer's attribute wins; the props name every declared prop (an unread one `_name`) and type the element's own without them, `Omit<PropsOf<"button">, "title">`; a listener of an event the element listens to runs after its own, `onClick$={[...syncListeners(onClick$), $((event, element) => { …; runListeners(onClick$, event, element); })]}`, since the loader runs an ancestor's listener before an element's second `$` handler (ADR-0118, ADR-0171)                                                                |
| `{...rest}` with `inheritAttrs: false`             | the same rest, spread last on that element, but for a slider's `value` (ADR-0172), without the `data-uf-*` scope attributes (the inline `restAttributes`), which the root keeps                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `<Control {...rest} />` with `inheritAttrs: false` | the props' rest on a child component (ADR-0136): the root merges `class` and `style`, and the child takes the rest, its `ref` signal included, `{...restAttributes(attributes)}`, typed `Omit<PropsOf<typeof Control>, …>`                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| A `ref` on a component that exposes nothing        | Qwik's element ref: the signal passes on in the rest to the root, or the root takes it beside its own, `ref={(element) => { input.value = element; if (ref) ref.value = element; }}`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `defineExpose({ focus })`                          | the consumer's `ref` signal holds the exposed QRLs from the component's render on (a `useTask$`), so a consumer's `onMounted` finds them, and is emptied when it goes (the inline `exposeRef`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `InjectionKey`, `provide`, `inject`                | `createContextId<T>(description)`, a ref key holding Qwik's `Signal`; `useContextProvider`; `useContext(key, (provided?) => …)`, which gives the fallback, or `undefined` without one: Qwik throws for a default that is `undefined`                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `<component is={…}>`                               | `const Tag = …;` before the return, or in the callback of the list whose item it reads, or of the fill it sits in, rendered `<Tag …>`; with listeners of its own, one tag per candidate, each with every listener inside it (`Tag === "a" ? <a …> : <button …>`), since Qwik 2.0.0-rc.5 attaches no `$` listener to a `<Tag>`; over components that take the default fill differently, one tag per candidate, each with only the fill it takes (`Tag === Rows ? <Rows default$={…} /> : <Plain>…</Plain>`, ADR-0128)                                                                                                                                                  |

Qwik's `<Slot />` projects a consumer's content once, and inside a fill a child renders it projects
the child's content. So a default slot is the render prop `default$`, as a scoped default slot is,
where the component may render it more than once at a time (`repeated`, ADR-0126) or renders it
inside a named or scoped fill of a child (`inFill`). For such a slot, a consumer passes its content
as `default$`, never as children (ADR-0128). The same goes for a default slot the component tests
or forwards (`tested`), since `<Slot />` has no presence API. Forwarded into a child's `<Slot />`, it
renders the child once per presence, so the child's own fallback shows where it's empty (ADR-0144).

A fill is a `$` scope and captures no plain function. That's why a setup function it calls is
declared in the fill's callback, its own calls written in place, under a separate name where the
component declares the function too. A listener or a `v-model` in a list inside a fill, or in a fill
whose component sits in a list, is written `$(…)`. Qwik's optimizer (2.1.0-rc.11) would hoist an
arrow's capture out of the fill.

An option without a `value` is selected by its text and expressions, as the DOM reads its value. One
that holds anything else (a conditional) shows unselected.

A conditional or a `<component is>` that a sibling follows sits in a separate fragment. Qwik's 2.0
betas' diff moved the siblings after a node it replaced, and a moved element lost its focus. Qwik
2.0.0-rc.4 changed that diff, and the fragment stays until a case shows it can go (ADR-0094).

## Scoped styles (M4)

A component that imports a stylesheet imports the sheet `compile()` scoped for it as a string, after
its other imports, and attaches it first in its body: `import styles from
"./Badge.uf.tsx.css?inline"` and `useStyles$(styles)` (ADR-0063). The shared JSX builder prints
`data-uf-<id>=""` on each element and the parent's attribute on a child's tag. It prints the child's
`-s` on the content filled into a child whose sheet uses `:slotted()`, through `<Slot />` and QRL
render props alike.

A component also takes the scope attributes of its styled parents. Each of its root nodes spreads
them (`scopeRoots`, where Vue's fallthrough reaches), each candidate tag of a root `<component is>`
with listeners included: `{...scopeAttributes(attributes)}`, from the rest of its props pattern, or
from the props object in the object form.

A component without props takes one, typed `object`. A
root that spreads the props' rest takes them in it (ADR-0118), and where another element spreads it,
the root keeps them. The shared helper keeps only the `data-uf-*` keys.

`useStyles$` adds a sheet to the page as its component first renders, a parent's before its
children's. The other targets load sheets in import order. So `sheet-order` is unsupported (UF4002,
info), reported at a component's first stylesheet import.

Qwik's server writes the sheet as a
`<style q:style>` where the component renders, before its root. The normalizer leaves it out of
Qwik's markup, and `:first-child`, `:nth-child()` and `+` count it in the server's markup.

## Composables (M5)

Each composable of a `.uf.ts` module is its own module, `useToggle.ts`, holding a `use*` hook
(`src/composable.ts`, ADR-0069): `export function useToggle(initial: boolean)`. Its setup is planned
and printed as a component's is (`src/plan.ts`, `src/setup.ts`), with `useSignal`, `useComputed$`
and tasks. It returns what the source returns: its signals as they are, and each function as the
`$()` QRL its caller's client code calls, never moved to module scope.

A hook's `$` scopes capture only what Qwik serializes, never a plain function (optimizer C02), so
its parameters take the forms Qwik captures:

- A value is taken as written, `initial: boolean`, and read once.
- A getter, `price: () => number`, is the signal its caller computes with `useComputed$`,
  `price: ReadonlySignal<number>`, and each call reads it: `price()` is `price.value`. A task
  tracks it through a function, `track(() => price.value)`, since `track` infers a value only
  from a writable signal.
- A callback, `onLimit: (count: number) => void`, is the QRL its caller makes with `$()`,
  `onLimit: QRL<(count: number) => void>`. A statement call of a callback that returns `void` or
  a promise runs without waiting, as an emit does: `void onLimit(count.value)`. A call whose value
  is used is awaited.

What those forms can't keep is UF1002, at the read, and the hook isn't emitted:

- a getter read other than by a call or a test (passed on, kept or aliased), since it's a
  signal
- a callback read other than by a call or a test, or called in a function of the code's own (an
  array method's callback, a comparator, a timer's), which can't wait for a QRL's promise
- a value whose type holds a function, or a setup `const` whose value holds one by the types it
  reads, read where a `$` scope captures it, since Qwik serializes what a `$` scope captures
- a setup `let` or `ref` whose initial value holds a function, since each is a signal.

Types are read as written: an argument's annotation, a member's declared type, a call's declared
return type (each part's, for a union of functions such as an optional one) and an assertion's type.
The same goes for an array's elements (and its copies, `slice()`, and elements, `at(0)`), and for
what an array's `map` or `reduce` callback returns where its parameters are plain names and its body
an expression.

A function's `bind` and a setup function's declared return type are read too. So are the module's
own declarations, with the interfaces they extend and their type arguments substituted, through
`Readonly`, `Partial`, `Required`, `NonNullable` and a union's `undefined`. That means
`const step = options.step` with `step: number` holds no function, and
`const format = options.make()` with `make: () => (value: number) => string` holds one.

Where those types don't give a value's type exactly, a value holds a function exactly when what it
reads holds one. Cases like that are a global's call, a callback with a destructured, default or
rest parameter or a block body, a generic function's result, and a setup function without a return
type. A primitive holds none, so `options.name.toUpperCase()` holds none. An imported type, a class
and a composable's own type parameter aren't seen: each is free.

A test of an optional getter or callback, whether the caller passed it, reads the signal or the
QRL itself: `limit ? Math.min(price.value, limit.value) : price.value`, and
`if (onChange) void onChange(next)`. A test is an `if`'s, a loop's or a `?:`'s test, `!`, a
comparison, the left of `&&`, or an operand of `&&`, `||` or `??` that is itself in a test.
`typeof limit` isn't one: a signal is no function.

A component calls a composable at the top of its setup, as the source does, and imports the hook
from its output beside the `.uf.ts`: `const { on, toggle } = useToggle(false);`, destructuring
only the members the output reads (`src/setup.ts`). Each argument takes its parameter's form:

| Source                                     | Qwik                                              |
| ------------------------------------------ | ------------------------------------------------- |
| a value, `useToggle(false)`                | as written, read once                             |
| a getter, `useTotal(() => quantity.value)` | `useTotal(useComputed$(() => quantity.value))`    |
| a callback, `useCounter((n) => …)`         | `useCounter($((n) => …))`, the QRL the hook calls |

What the call gives is read as the hook returns it. A ref or a derived value is its signal, read
through `.value` as written and tracked by a task as a component's own signal is.

A constant is as
written. A function is the hook's QRL. Client code calls it as it calls a local QRL (awaited where
the call is a statement or its value is used, floated where the function is async).

Every function the hook returns is a QRL, and a QRL's call gives a promise. So a call of one in the
template (a slot's fill included, which is a render prop), a getter or a value the setup evaluates
is UF1002, at the call.

An argument whose code reads a member of its own call, directly or through the setup declarations it
reads, another call's arguments among them (`useCounter(3, () => reset())`), is UF1002 at the read.
Qwik makes the argument's QRL or signal before the call returns, so it would capture the member
before it exists.

Qwik's optimizer captures a destructured call's members through an object it names after the hook.
Where one call's argument reads another call's members, it can name two calls of one hook alike. So
once one call of a hook is read so, every call of that hook is a separate object, destructured after
it: `const counter_1 = useCounter(4, …);` then `const { reset: resetB } = counter_1;`.

A module's values reach an output as module-level bindings, which a `$` scope reads without
capturing them, since the optimizer imports them into the segments it writes (ADR-0070,
`src/modules.ts`). A value imported from a relative `.ts` module is imported from the output tree's
copy of the module as the source imports it. A top-level `const` the output reaches is declared at
module scope as written, in source order, with the module's types its annotations name. A function
or a `const` that reads only them moves to module scope with them.

Where a source holds several components or composables, its main one declares every module value any
of them reads and exports those the others read, `export { STEP };`. Each other one imports what it
reads from the main one's output, `import { STEP } from "./Pair"`, and reads it only inside its
function. So the files join into one module (ADR-0053).

## Toolchain

Tests and tooling use three Node and browser entries (plan §5.7, `Toolchain` in
`@unframework.dev/codegen`):

| Entry                                           | What it is                                                                                                                                                                                                                                                |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@unframework.dev/target-qwik/toolchain`        | `toolchain`: the Vite configuration of `browser` and `ssr` projects (`qwikVite` with `srcDir` at the project root, `csr` in the browser, no app entry, HMR, the image dev tool and the inspector off, and the qwikloader kept in a build), L3, L4 and L5. |
| `@unframework.dev/target-qwik/toolchain/client` | `mount`: a client-only render with the qwikloader, settled with Qwik's render promise. Every mount needs a fresh container.                                                                                                                               |
| `@unframework.dev/target-qwik/toolchain/server` | `renderToString`: `renderToString` from `@qwik.dev/core/server` into a fragment container, returning only the component's HTML.                                                                                                                           |

- **L3** runs the Rust optimizer from `@qwik.dev/optimizer` (the exact version `@qwik.dev/core`
  depends on, checked at start) over each file, for the client and the server, with the `segment`
  entry strategy. The run comes after a strict parse of the file as TSX, or as TypeScript for a
  `.ts` module, which the optimizer would repair silently otherwise.
- **L4** runs TypeScript 7 (tsgo) once over every file, through a temporary tsconfig in
  `<toolchainDir>/.uf-tmp/` that extends `<toolchainDir>/tsconfig.json`. In this repo the
  toolchain directory is `tests/toolchains/qwik`.
- **L5** (ADR-0042) runs oxlint with the shared baseline and eslint-plugin-qwik as a JS plugin
  (`tests/toolchains/qwik/output.oxlintrc.json`), and, at the same time, ESLint with the
  plugin's type-aware rules, `valid-lexical-scope` and `use-async-top`, through typescript-eslint
  (`src/toolchain/lint.ts`, ADR-0045). Their results are merged by file.

All three reject when they can't start. L5 turns `qwik/no-use-visible-task` off (ADR-0048): the
hooks that run after the DOM has rendered, in the browser only, are visible tasks. The type-aware
rules read types, which oxlint gives no JS plugin. And typescript-eslint can't load TypeScript 7,
the toolchain's own for tsgo.

So ESLint runs from a lint host on TypeScript 6 that the toolchain directory installs,
`@unframework.dev/toolchain-qwik-eslint` (`tests/toolchains/qwik-eslint/eslint.config.js`, the two
rules alone). It types the files through a temporary tsconfig that extends
`<toolchainDir>/tsconfig.json`, so the rules judge the types L4 checked. `valid-lexical-scope` is
why a function client code calls is a `$()` QRL or at module scope, and a setup `let` a signal. A
`$` scope captures only what Qwik can serialize, and never assigns a `let` it captures.

The mount adapter renders the component through `Host` (`src/toolchain/host.qwik.ts`), a
`component$` the optimizer compiles, which passes it the props a signal holds. `rerender` replaces
the signal's props whole, so an absent prop takes its default again (ADR-0043).

Both adapters hand the props over as a parent's written attributes do (`<Card bio={bio} />`, which
the optimizer compiles to `_jsxSorted`). So a `null` arrives as `null`, as it does through Qwik's
public `jsx()` or a consumer's spread (`<Card {...user} />`) from Qwik 2.0.0-rc.3
(`src/toolchain/element.ts`).

A rerender whose props gain a key (a parent's spread) reaches the
template. It doesn't reach a `useComputed$` or task that read the key while it was absent
(`late-prop`, unsupported). They rely on Qwik internals (`_jsxSorted`, `_getDomContainer`,
`_waitUntilRendered`) until Qwik 2 has public ways to do both.

Handlers, tasks and local functions load lazily: each runs once its QRL has resolved. A QRL resolves
on its first run, through the dynamic import of its segment the optimizer writes. The browser
answers that import in a later task, even when Qwik's preloader has fetched the segment. Once
resolved, a QRL runs inside the event's dispatch.

The browser configuration passes every QRL a module creates, and its segment's import, through a
registry (`src/toolchain/loads.ts`, a Vite plugin for browser projects only). The adapter checks an
app whose listeners have each run once (ADR-0050).

Before it renders, and before each input of an
action, it loads every segment the component's QRLs reference and resolves the QRLs (`preload`). So
the handlers of one input run in the DOM's order. It orders no import: one it didn't preload is
handed over as the browser answers it.

So no browser test sees a listener's first run, and ADR-0050 declares it instead. Until its code has
loaded, a listener runs after the event's dispatch, so it reads the DOM after the event's default
action and finds the event's `clipboardData` or `dataTransfer` empty. Until then, its controls do
nothing, and the listeners of one input run in the order their code arrives. Of these, a control
(`preventDefault()`, `stopPropagation()`) that a `$` function's body calls on its event during the
dispatch is reported on the console (`[uf qwik] …`, L13).

`settle` waits for every import in flight and Qwik's render. `interact` runs an input of a user's
action. Then it waits for the handlers it started, or until those left have waited two tasks on
something other than a segment (a handler awaiting the user's next click).
`test/loads.browser.test.ts` pins the model.

The test builds define `globalThis.qTest` as `false` (Qwik's plugin sets it under Vitest). So Qwik
reports an error a handler or a task throws (`QWIK ERROR`, L13) and rethrows it. The test's
listeners are QRL props (`onChange$` for an event `change`).

`test/behaviour.browser.test.ts` runs what the corpus relies on (read after write, watch timing,
lifecycle, listeners and their options) on small sources (`test/behaviour/*.uf.tsx`) this target
compiles in the browser project (`test/sources.ts`). `test/events.test.ts` pins the listener
names against Qwik's JSX types.

`test/attributes.test.ts` type-checks every attribute the authoring types declare against
Qwik's JSX types as the target writes it: the names, the number- and boolean-typed values, the
untyped attributes, and the bound values Qwik types narrower than the authoring types, pinned.
