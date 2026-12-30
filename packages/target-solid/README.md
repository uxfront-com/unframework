# @unframework.dev/target-solid

The Solid 1.9 target of the Unframework compiler: one function component in TSX per source
component, written as a Solid developer would write it (plan §6).

```tsx
import { type JSX, Show, createMemo, createSignal, mergeProps, untrack } from "solid-js";

export interface CounterProps {
	initial?: number;
	step?: number;
}

export interface CounterEvents {
	onChange?: (value: number) => void;
}

export default function Counter(
	rawProps: CounterProps & CounterEvents & { class?: string; style?: JSX.CSSProperties },
) {
	const props = mergeProps({ initial: 0, step: 1 } satisfies Partial<CounterProps>, rawProps);
	const [count, setCount] = createSignal(untrack(() => props.initial));
	const doubled = createMemo(() => count() * 2);

	function increment() {
		setCount(count() + props.step);
		props.onChange?.(count());
	}

	return (
		<div class={props.class ? `counter ${props.class}` : "counter"} style={props.style}>
			<output>{count()}</output>
			<Show when={doubled() > 10}>
				<span>Big</span>
			</Show>
			<button type="button" onClick={increment}>
				+{props.step}
			</button>
		</div>
	);
}
```

- The type declarations the props use, copied as written (exported as in the source). Props are
  never destructured (`solid/no-destructure`): Solid's props object is reactive, and every read is
  `props.label`. Defaults go through `mergeProps`, typed `satisfies Partial<Props>` so that literal
  defaults keep their types. It applies a default when a prop is absent or `undefined`, and keeps
  `null`, as the other targets do.

  When a default holds an object or an array literal, the defaults are a separate
  `const defaults: Required<Pick<Props, "attrs">> = { … }` instead. `satisfies` would keep the
  literal's own type, without the optional members it leaves out (`{ title: "t" }`) or with only the
  literals it lists (`["info"]` for `Tone[]`). And `mergeProps` would type the prop by both
  (`tones.includes(tone)` fails). A scalar's literal type is a member of its prop's, which
  `mergeProps` keeps.

  The object form keeps its name (`card.title`). A prop no expression reads takes no default, and a
  props object nothing reads is `_props` (an object form's name that is `_` and more is kept):
  unused bindings fail L5.

- The source's `import type` names the output reads, by name (ADR-0067): from a `.ts` module or a
  package as written, `import type { BadgeProps } from "./types"`, and from a child's output,
  `import Field, { type FieldProps } from "./Field"`. The output of the module's main component also
  writes the module's other type exports, among the copied types in source order (ADR-0068). They're
  an exported type no component reaches and a re-export (`export type { Tone } from "./types"`).
- A generic component is a generic function, `function List<T>(props: ListProps<T>)`. Its consumers'
  JSX infers `T` (ADR-0068). The interfaces the output declares for its events, models and slots
  take the type parameters their members read (`PickerSlots<T>`). So a scoped slot's fill is typed
  with the consumer's `T`, and a `<select>` bound to a model of `T` writes the chosen value as `T`.
- Expressions exactly as the source writes them, with each prop read through `props`. Conditionals
  are Solid's control flow. They test truthiness as the IR does (`0` renders nothing):
  `<Show when={c} fallback={…}>`, `<Show when={!c}>` when only the else branch renders
  (`<Show when={c}>` for `!c ? null : …`), and `<Switch>`/`<Match>` for a longer chain, an empty
  branch holding `{null}`.
- A branch that reads a binding its tests mention (those that hold or fail where it renders) and may
  narrow reads it through the accessor `<Show>`'s and `<Match>`'s callback receives
  (`src/narrowing.ts`). To TypeScript, their children are no branch of their condition, so
  `props.user.name` there would fail L4.
  What a component in the branch takes is the branch's read too: its props and listeners, a
  `<component is>`'s, and what fills their slots (`<Link href={pageHref(narrowed().href)} />`).

  A test narrows a path it reads as a truthiness test, a side of an equality, `typeof`'s operand,
  `instanceof`'s left, `in`'s right or a call's argument, and the paths that path is read through.
  It does so where the path's type may be a union or `null`/`undefined`. That type is read from the
  source: an optional prop, a type argument or an annotation, an alias or an interface the module
  declares, a member's type, an array's `length`, an initial literal. A type it can't read may be
  one.

  A branch whose tests narrow nothing it reads (`results.value.length > 0`, `total.value > 2`, a
  `number` or a `Task[]`) reads it as everywhere else:
  `<Show when={results().length > 0}>…{results()}…</Show>`. Where the branch's one test is exactly
  the path it reads through, the `when` is that test:
  `<Show when={props.user}>{(user) => <p>{user().name}</p>}</Show>`.

  Solid types the value `NonNullable<T>`. That type keeps the falsy literals (`""`, `0`) a
  truthiness test removes. So where the props' types hold one (read from their text,
  conservatively), the `when` is `props.limit || undefined`.

  TypeScript narrows that as the test
  does. Otherwise the `when` builds, inside the source's condition, an object of the paths the
  branch reads, read through the accessor:
  `<Show when={props.count !== undefined ? { count: props.count } : undefined}>{(narrowed) => <b>{narrowed().count.toFixed(1)}</b>}</Show>`.

  TypeScript narrows no call. So where that `when` reads a signal (a state's or a derived value's
  accessor, or an accessor of a branch around it), it reads each once, as the argument of an arrow
  it calls at once. TypeScript narrows that arrow's parameter:
  `<Show when={((user) => (user !== null ? { user } : undefined))(user())}>`.

  Each path is the longest prefix of a read that the tests have read wherever the branch renders,
  with every object on the way present. It's `res` of `res.value.t` when the test is `res.ok`. In
  the else of `box.inner && box.inner.title.length > 3`, it's only `box.inner` of
  `box.inner?.title`. That test may not have read `box.inner.title`.

  The `when` reads it before the branch would, so it reads nothing the source might not. The rest of
  the read stays as the source writes it (`inner?.title`).

  An else or a branch of a chain that does
  is a `<Match>` whose `when` is the source's chain up to it, with failed tests leaving nothing
  (`typeof props.value === "string" ? undefined : props.value !== null ? { value: props.value } : undefined`).
  So TypeScript narrows by every failed test, and `<Match>` evaluates it only where they failed. A
  branch that needs none stays a plain `<Match when>` or the fallback.

  A negated test's else (`!user ? A : B`) is `<Show when={props.user} fallback={A}>`. An accessor is
  named after its binding or last property (`value` for one no target can declare). It takes a free
  name where that would capture a name the output prints as it is, the object form's parameter, an
  import or helper, or another callback's around it. It takes a state's or a derived value's own
  name only in a branch without a listener or a template ref.

  A handler in a branch that reads what its tests narrow is one call (UF3029). It runs while its
  element and so its branch are there: its arguments read through the accessor too
  (`<button onClick={() => greet(owner().name)}>`). Object-valued branches' accessors are `narrowed`
  (`narrowed_1` inside another).

  The branches aren't keyed (ADR-0036, as M2 amends it). Solid calls the callback once while the
  `when` stays truthy. So the branch keeps its DOM, focus and state when the value changes, and the
  accessor reads the latest value.

  TypeScript narrows no call. So a branch whose expressions narrow
  a received path further (`user.nick ? user.nick.trim() : "none"`) is keyed instead, with the
  values themselves (`<Show keyed when={props.user}>{(user) => …}`), and re-creates its DOM when
  they change. A test whose operands read no path it tests
  (`entry.page === current ? "true" : "false"`) narrows no read, and keys no branch on its own.

  Solid calls the callback untracked, so a branch that is one interpolation is a fragment
  (`{(user) => <>{user().name + props.label}</>}`). Solid compiles that to a memo. The rules are
  syntactic: a value taken where none was needed renders alike.

- Lists are `<KeyedFor each={items} by={(item) => item.id}>{(item) => <li>…</li>}</KeyedFor>`.
  That's a shared helper over `<For>` whose rows follow the source's `key`, printed as `by`
  (`keyed-identity`, emulated, ADR-0096). `<For>` follows the items themselves, so an item replaced
  by a copy of the same key would get a new row.

  A row is an object of getters named as the item, read as `item.value` and `item.index`. TypeScript
  narrows these as it narrows a prop. `by` takes the item and the index as values, as the key reads
  them. A parameter neither callback reads is left out of it.

- `directive` is emulated (ADR-0099): a ref factory, `ref={vFocusTrap(() => open())}`, joined to the
  element's own ref callback where it has one. The factory's `onMount`, effect and `onCleanup` queue
  the hooks through a shared `queueHook`, which runs them in Vue's order.
- `transition` is emulated (ADR-0100): a shared component, `Transition`, resolves the child with
  `children()`. It renders a signal of the elements it keeps, the shown one and each one leaving
  until its leave ends, and runs Vue's classes on each. The server renders the child as it is.
- `teleport` is emulated (ADR-0098): a shared helper, `Teleport`, inserts the element into `to` once the component has mounted, as `<Portal>` does in `<head>`, with no wrapper, in a root its owner owns.
- HTML's attribute names as written (`class`, `for`, `tabindex`, `readonly`), which Solid's JSX
  takes. SVG's in their own case (`viewBox`, `stroke-width`). Every bindable boolean attribute is
  one Solid's compiler sets as a boolean, so none needs `bool:` (`test/attributes.test.ts`).

  An attribute Solid's types don't let an element take, although the authoring types do, is an
  object spread (SVG's presentation attributes on gradients, filter primitives and `<stop>`,
  `direction`, `overflow` and `visibility` on most elements, `edgeMode` on `<feGaussianBlur>`,
  `lengthAdjust` on `<textPath>`, `href` on `<mpath>`, `tabindex` on `<dialog>`). Solid renders it
  as written: `<stop offset="0" {...{ fill: props.colour }} />`. Alone on its element, or where the
  types forbid it, the object is typed `Record<string, unknown>`, as TypeScript checks it otherwise.

- `class="a b"` for static names, and `classList={{ active: props.active }}` for toggles beside
  them, a condition that may not be a boolean in `Boolean(…)`. A lone string part is the class
  itself (``class={`tone-${props.tone}`}``). Any other class goes through `cx`, a helper shared in
  the tree's `_unframework/cx.ts` (`class={cx("badge", props.tone, { active: props.active })}`).
  Solid's `class` takes one string, and a `classList` beside a dynamic `class` would lose its
  toggles when the class changes. The `class-binding` capability is emulated.
- `style={{ color: "red", "margin-top": props.gap, "--gap": props.size }}`, with kebab-case keys and
  number literals as strings (`"line-height": "1.5"`, which `solid/style-prop` asks for). A static
  style string becomes such an object too.
- A spread written out key by key (`title={props.attrs.title}`, through `?.` when the source
  may be absent), its `class` merged into the element's `cx`: Solid's own spread would let the
  later `class` win (ADR-0039).

Three rewrites keep the output what Solid's tools expect:

- an interpolated conditional whose branch prints as a bare name (a setup constant, `undefined`, or
  a value a keyed callback received, never a list's item, which prints as `item.value`) is a
  `<Show>`, as `solid/prefer-show` asks. `{done ? title : "-"}` becomes
  `<Show when={done} fallback={"-"}>{title}</Show>`.
- Solid compiles static content into an HTML template, where the browser drops a line feed
  right after `<pre>`. A line feed that would start a `<pre>`'s template (text after only
  expressions, `<pre>{name}{"\n"}{street}</pre>`) is inserted instead, as `{["\n"]}`.
- Solid's server compiler escapes an expression's value. It writes the string literals it finds
  inside a conditional, a `+`, the right of `&&` or a child's template literal into the HTML as they
  are. Such a literal holding `<` or `&` (`"` or `&` in an attribute) is wrapped in `String(…)`.
  That's the same string, and the compiler escapes it: `{done ? String("<b>") : props.name}`.

## Setup, state and effects (ADR-0045, ADR-0046, ADR-0048)

The setup's items in source order (`src/setup.ts`), after `mergeProps`:

| Source                                        | Solid                                                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `const count = ref(initial)`                  | `const [count, setCount] = createSignal(untrack(() => props.initial))`; no setter when nothing writes it                 |
| `count.value`, `count.value += step`          | `count()`, `setCount(count() + props.step)`                                                                              |
| `const total = computed(() => …)`             | `const total = createMemo(() => …)`, read `total()`                                                                      |
| `` const label = `…${name}` `` (setup-once)   | ``const label = untrack(() => `…${props.name}`)``                                                                        |
| `let timer`                                   | `let timer` as written                                                                                                   |
| `function save() {…}`, `const save = () => …` | as written, with no `batch`                                                                                              |
| `watch(source, cb, options)`                  | `createWatcher(source, cb, options)`, an inline helper                                                                   |
| `watchEffect((onCleanup) => …)`               | `createWatchEffect([sources], (onCleanup) => …)`, an inline helper over the values it reads                              |
| `onMounted(cb)`, `onUnmounted(cb)`            | `onMount(cb)`, `onMount(() => onCleanup(cb))`, before the first watcher                                                  |
| `useTemplateRef<T>()`                         | `let field: T \| null = null`, set and emptied by the element's `ref` callback                                           |
| `useId()`                                     | `` `uf-id-${createUniqueId()}` ``                                                                                        |
| `await nextTick()`                            | `await nextTick()`, a shared helper resolving a promise                                                                  |
| `if (isDev) { … }`                            | `if (isDev) { … }`, `isDev` from `solid-js/web`, in `untrack` at the top level where it reads a prop or state (ADR-0117) |

- Signals apply a write at once: a read after a write sees it, after `await` too. Solid updates the
  DOM and recomputes the memos that read it as the write is made. Client code is copied as written,
  with no `batch`: the watchers, not the writes, give the contract's timing. A `batch` the compiler
  adds would drop the pending updates of a run that throws, and couldn't reach past an `await`.

  So the template and the getters run on each state between two writes of one synchronous run. Vue's
  run on its last state only. A template or a getter that throws on such a state (a list shrunk
  before its selected index moves), or a run that hides an element and shows it again (which Solid
  then creates anew, without its focus), is a declared difference (ADR-0048).

- The watcher rule (the `interactivity` capability, emulated, `src/helpers.ts`, ADR-0048). A watcher
  is a job of a scheduler, Vue's, printed after the component:
  - `createWatcher` tracks its source (each source of an array) with `createReaction`. The reaction
    queues the watcher when a value it read is written, and tracks nothing more until the flush.
  - the first write that queues a watcher queues the flush, one microtask. So the flush runs once
    the synchronous code that wrote has finished: the handler, the timer's callback, the
    continuation after an `await`, whatever blocks, guards, loops, `try`s and calls it holds.
  - the flush runs each queued watcher once, in the order they were queued. Those that run before
    the DOM updates go first, then those after it (`flush: "post"`). It runs again while a watcher's
    writes queue others, as Vue's pre and post queues do. Solid has updated the DOM at each write,
    so a watcher after the DOM updates sees what the earlier ones wrote.
  - a watcher reads its source again, tracking it again. It calls back where the value differs
    (`Object.is`, each value of an array) from its value at the last callback or at its creation.
    The callback gets that value as `previous` and a cleanup registrar whose cleanups run before its
    next callback and when the component is removed. A value written away and back calls nothing.
  - an immediate watcher calls back at once, during the setup (the server's too, as Vue's), with
    no previous value (`[]` for an array of sources).
  - `createWatchEffect` takes the props, state and derived values the effect reads. UF2015 keeps
    those to the effect's straight-line start (its own reads, then those of the functions it calls,
    but none in code it hands on to run later: a timer's, a `then`'s or `onCleanup`'s callback). The
    helper runs the effect once the component has mounted, and again with the post watchers whenever
    one of them has been written, even back to its value, as Vue's runs again after a write of a ref
    it read.
  - each watcher's teardown is a cleanup of an `onMount` created where the watcher is, and none
    runs on the server.

  So a synchronous run of client code calls each watcher back once at most, whatever its shape, and
  writes separated by an `await` call it back once on each side, as on Vue. Writes made while Solid
  renders (an immediate watcher's during the setup) flush after the mount. Vue flushes them before
  its mounted hooks. `nextTick` resolves a promise: its continuation runs after the flush the writes
  before it queued.

- What the setup evaluates once reads props and state in `untrack`, as `solid/reactivity` asks. So
  does a function that rule would report (`src/untracked.ts`), where it reads a prop, state or a
  derived value, or calls a local function that does (its own reads, and those of a synchronous
  array callback it calls).

  That covers a promise continuation (`.then((step) => untrack(() => …))`, an async one
  `.then((n) => untrack(async () => …))`), and an array method's callback the rule doesn't read as
  its caller's (an async one, a comparator, `reduce`'s with a first value:
  `ids.map((id) => untrack(async () => { … }))`). It covers an arrow kept in a variable
  (`stop = () => untrack(() => { … })`), and an arrow passed to a function (a local one,
  `queueMicrotask`) from a function the rule doesn't track, a setup function or a native listener's
  `handleEvent`: `update((list) => untrack(() => [...list, draft()]))`.

  From a watcher's callback, a hook or an `on…` prop's handler, the rule tracks such an arrow. It
  tracks a timer's, a listener's, an observer's and a `create…` call's callback from anywhere. So
  those stay as written. Each runs outside any tracking scope, so `untrack` changes nothing but says
  so.

- An async `watchEffect` is the helper's callback as written, an `async` arrow. The rule reads a
  `create…` call's callback as called later, async or not. Its sources are listed, so what it reads
  after an `await` is no dependency, as on Vue.
- A read the source's TypeScript narrows keeps its narrowing (`src/asserted.ts`). The analyzer marks
  each read of a ref's value or a prop that a condition shows present (`BindingReference.narrowed`).
  Solid reads state and derived values through a call, and TypeScript never narrows a call. So such
  a read gets a non-null assertion: `if (selected.value) emit("select", selected.value)` is
  `if (selected()) props.onSelect?.(selected()!)`, and `if (!draft.value.email) return;` makes the
  read after it `draft().email!`.

  A destructured prop is `props.x`, a property TypeScript narrows in the function that tests it. It
  doesn't narrow it in a closure of that function, where it gets an assertion too (`props.owner!`).
  A read inside a narrowed branch's handler reads the branch's accessor instead (src/narrowing.ts),
  and an unmarked read is never asserted.

- `createWatcher`'s previous value is typed `T` (`T | undefined` on an immediate watcher, and a
  mutable tuple for an array of sources, which a callback may annotate). Solid's `on` types it
  `T | undefined` and runs its cleanups on every re-run, which the contract forbids. A callback's
  and an effect's return value is `unknown`: an async one's promise is ignored, as on Vue, and
  passes `no-misused-promises`. Only the helpers, signatures, options and timings an output uses are
  printed: where every watcher runs after the DOM updates, the scheduler keeps one queue and a call
  names no `flush`.
- `onUnmounted` hooks are written before the first watcher or `watchEffect`, in reverse order. Solid
  disposes a component's computations in the reverse of their creation (solid-js 1.9 `cleanNode`).
  Each hook, as each watcher's teardown, is a cleanup of a separate `onMount`. So every watcher's
  and effect's cleanup runs before the hooks, and the hooks run in source order, as on Vue.
- Constants and functions that capture nothing of the component move to module scope
  (`unicorn/consistent-function-scoping`).

### Async setup (ADR-0101)

The awaits open an async setup, so they run in one `createResource`. Its fetcher awaits each in
order and returns their values as a record. The rest of the setup and the template wait for it in
the function child of `<Show>`, inside a `<Suspense>` with no fallback:

```tsx
const [awaited] = createResource(async () => {
	const user = await loadUser(props.id);
	return { user };
});

return (
	<Suspense>
		<Show when={awaited()}>
			{(resolved) => {
				const { user } = resolved();
				const [visits, setVisits] = createSignal(user.visits);
				return <p>…</p>;
			}}
		</Show>
	</Suspense>
);
```

- The server render waits for the `<Suspense>` and writes the resolved template. A resource
  read with no `<Suspense>` around it would render nothing there.
- The fetcher runs untracked, so a prop an awaited expression reads is read once, with no
  `untrack`, as the source's rule asks.
- `when` tests the record, so a falsy awaited value still renders.
- The rest of the setup closes over `props` in the callback. An inner component that took the
  awaited values as props would fail `solid/reactivity` (L5).
- `useId()` is created above the resource, where hydration still runs, so it keeps the server's id.
  The subtree the callback renders is created anew on the client.
- A parent's `ref` gets the exposed functions once the setup resolves, as on Vue.
- Declared: after hydration, Solid creates the component's subtree again once its setup resolves, so
  focus and selection inside it reset. With the data Solid's server render serializes by default,
  the client hydrates in place and doesn't run the setup again. The harness renders with
  `noScripts`, which leaves that data out. A setup whose promise rejects throws from the resource's
  read.

## Composables and shared modules (ADR-0069, ADR-0070)

A `.uf.ts` module's composable is a separate module, `useToggle.ts` (`src/composable.ts`). It holds
the source's exported function, its parameters and type parameters as written, and its setup lowered
as a component's (above). It returns an object of accessors for its state and derived values, with
its functions and constants as they are. Getter and callback parameters are called as the source
calls them.

```ts
import { createSignal } from "solid-js";

export function useToggle(initial: boolean) {
	const [on, setOn] = createSignal(initial);

	function toggle() {
		setOn(!on());
	}

	return { on, toggle };
}
```

| Source                                          | Solid                                                                               |
| ----------------------------------------------- | ----------------------------------------------------------------------------------- |
| `import { useToggle } from "./useToggle.uf.ts"` | `import { useToggle } from "./useToggle"`                                           |
| `const { on, toggle } = useToggle(false)`       | as written; `on.value` is the accessor's call, `on()`, and `toggle()` is as written |
| `const { matches: wide } = useMediaQuery(q)`    | as written, read `wide()`                                                           |
| a getter argument, `() => price`                | `() => props.price`, which the composable reads reactively                          |
| a callback argument                             | an arrow, which the composable's client code calls                                  |
| `import { SIZES } from "./tokens"`              | as written, from the copy of `tokens.ts` beside the outputs                         |
| `const STEP = 2;` above the component           | as written, at module scope, before what the setup hoists                           |

- In a generic composable or component, a state whose type names a type parameter, or whose type is
  inferred from anything but a literal (`ref(initial)` with `initial: T`), is written through an
  updater, `setLocal(() => next)`. Solid's setter calls a function it's given, and a `T` may be one.
- The module's constants a component or a composable reaches, and those they read, are declared as
  written, with the module's types they name. So is an imported value a `typeof` queries
  (`keyof typeof SIZES`). A composable's parameter types are imported as the source imports them.
  Every module name is reserved before the output claims its own, so each keeps its name.
- A setup function that reads only module values and other hoisted names moves to module scope
  beside them. A setup binding named like a module value stays in the component, which shadows it as
  the source does.
- A source's outputs load as one module, joined in source order (ADR-0053). In it, a name is
  declared once and a constant runs as the module loads. So in a source with several components (or
  a `.uf.ts` module with several composables), the main one declares every module value any of them
  reaches, with the types those name. It exports what the others read (`export { STEP };`).

  The others import it from there, `import { STEP } from "./Pair"`, as a sibling's injection key is
  (ADR-0054). They keep in their function a setup constant that reads one, directly or through the
  functions it calls. Those functions may still move to module scope, since their bodies run later.
  So the joined module reads a module value only after the main output declares it, whatever the
  join's order and the files' import cycle.

  The joined module then exports those names beside the
  source's own.

- A composable's watchers keep their own module's queue (`createWatcher`), apart from the
  caller's, so `composable-effect-order` is unsupported (UF4005, info). Its hooks attach to the
  calling component, so they run on its mount and unmount, once for each call.

## Events, refs and emits (ADR-0047, ADR-0049)

- A listener is Solid's event prop by its own spelling (`onClick`, `onKeyDown`, `onDblClick`,
  `src/listeners.ts`, a total table over the IR's DOM events, pinned against Solid's types). Solid's
  compiler delegates 22 events (`click`, `input`, `keydown`…) to one listener on the document. That
  listener walks the event's path from its target, so their order and `stopPropagation()` hold among
  them.

  Solid's compiler listens natively to every other event (`focus`, `blur`, `change`, `submit`),
  which keeps its own semantics. A listener with an option is a native one:
  `on:click={{ handleEvent, capture: true }}` (`once`, `passive`).

  A delegated listener would run
  after every native one. So where a component listens to a delegated event natively after its
  target (`once`, `passive`), its plain listeners of that event are native too (`on:click={save}`).
  They all run in the DOM's order.

- Solid takes one listener of an event per element (`solid/jsx-no-duplicate-props`). An element's
  others of that event, and a listener Solid's props can't type (`encrypted` off media elements,
  `click`'s `PointerEvent`), are added from its `ref` callback with `addEventListener`. Where an
  element listens to one event more than once in one phase (`onClick` and `onClickOnce`), its `ref`
  callback adds all of them, in attribute order, so they run in that order. Solid's compiler orders
  an element's `ref` and listener props by their attributes, in reverse.
- A `v-model` counts as its element's first listener of its event (ADR-0146). Beside one plain
  listener, one event prop holds the write, then the listener's own code:
  `onChange={(event) => { setAgreed(event.currentTarget.checked); save(); }}`. Beside a `once`
  listener or several of them, the `ref` callback adds the write, then each listener. Where
  `modelText` listens from the `ref`, the element's native listeners of that event are added after
  it.
- A template ref is a `let` the element's `ref` callback sets, and empties on cleanup, when the
  element's branch is removed: `let field: HTMLInputElement | null = null;` and
  `ref={(element) => { field = element; onCleanup(() => { field = null; }); }}`. Its value is
  `T | null`, as the source's is, so the source's own annotations (`let stored: T | null`)
  type-check.
- The component's events are props, typed by a generated interface beside its props type
  (`CounterProps & CounterEvents`, `onChange?: (value: number) => void`), called
  `props.onChange?.(value)`.

Every name the output introduces (`props`, `rawProps`, `_props`, `defaults`, `cx`, setters,
`createWatcher`, `createWatchEffect`, the scheduler's `queuedWatchers`, `queueWatcher` and
`flushQueued`, `nextTick`, `KeyedFor`, `narrowed`, the events' interface, the `solid-js` imports) is
claimed around the source's own names, so none captures another. The target reports one difference,
`composable-effect-order` (UF4005, info). What else Solid can't render as the other targets do is
the analyzer's to reject (ADR-0033).

The shared helpers are separate modules in the tree's `_unframework/` (ADR-0121). They go through
`EmitContext.helper`, and `src/shared.ts` prints them: `cx.ts`, `styleProperties.ts`,
`scopeAttributes.ts`, `modelText.ts`, `selectOptions.ts`, `nextTick.ts`, `queueHook.ts`,
`KeyedFor.tsx`, `Teleport.tsx` and `Transition.tsx`. Each imports Solid by its own names, so its
text depends only on the helper.

One that holds JSX is a `.tsx` module. Solid's compiler transforms
it as it does a component.

A component, a composable and a directive module import each helper without the extension:
`import { cx } from "./_unframework/cx"`. The components of one source import it under one name.
That's `cx as cx_1` where one of them declares `cx`, since a source's outputs are joined into one
module where it's loaded (ADR-0053). A context without `helper` gets every helper printed inline
after the component, as before.

The watchers and their scheduler stay inline, since each output tailors them and their queue is
the file's. So do `restAttributes`, `textCaret`, `toggle` and `selectedValues`, each short and in
few files.

| Capability                                     | Cell                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `interactivity`                                | emulated: `createWatcher` and `createWatchEffect` over a scheduler; signals, listeners and hooks are Solid's |
| `event-capture`, `event-once`, `event-passive` | native: `on:event={{ handleEvent, … }}`                                                                      |
| `event-semantics`                              | native: some events delegated, the others native                                                             |
| `use-id`                                       | native: `createUniqueId`                                                                                     |
| `async-setup`                                  | native: `createResource`, with the rest of the setup in a `<Show>` callback inside `<Suspense>` (ADR-0101)   |
| `next-tick`                                    | emulated: `nextTick`                                                                                         |
| `class-binding`                                | emulated: `cx`, which reads an array's entries where a part may be an array or an object (ADR-0065)          |
| `style-binding`                                | emulated: `styleProperties`, a style bound to a value as an object with kebab-case keys (ADR-0065)           |
| `child-root-scope`                             | emulated: `scopeAttributes`, the props' `data-uf-*` keys, spread on the root nodes, and `restAttributes`     |
| `model-array`                                  | emulated: `toggle`, and `selectedValues` for a multiple select                                               |
| `model-modifiers`                              | emulated: `modelText`                                                                                        |
| `reactive-context`                             | emulated: `refObject`, an object whose `value` getter reads the signal                                       |
| `keyed-identity`                               | emulated: `KeyedFor`, a list whose rows follow the source's `key` (ADR-0096)                                 |
| `composable-effect-order`                      | unsupported (UF4005, info): a composable's watchers keep its own module's queue (ADR-0069)                   |
| everything else                                | native                                                                                                       |

## Composition (ADR-0053, ADR-0054)

Everything a parent passes is a prop, read through the props object (`src/composition.ts`):

| Source                                         | Solid                                                                                                                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import Field from "./Field.uf.tsx"`           | `import Field from "./Field"`; a component that renders itself calls its own function                                                                                 |
| `<Field label="Name" tone={tone.value} />`     | `<Field label="Name" tone={tone()} />`                                                                                                                                |
| `onClear={clear}` on a component               | `onClear={clear}`, the handler taking the event's payload                                                                                                             |
| a component as a `.map` root                   | `<KeyedFor>`, as an element                                                                                                                                           |
| `defineSlots<{ … }>()`                         | an interface of props: `children?: JSX.Element`, `title?: JSX.Element`, `item?: (props: P) => JSX.Element`                                                            |
| `{slots.default?.()}`, `{slots.title?.()}`     | `{props.children}`, `{props.title}`; `{props.item?.({ get item() { … } })}` for a scoped slot                                                                         |
| `{slots.title?.() ?? <em>None</em>}`           | `{props.title ?? <em>None</em>}`                                                                                                                                      |
| `slots.title` as a condition                   | `props.title`                                                                                                                                                         |
| a fill, `{{ title: () => <h2 />, item }}`      | `title={<h2 />}`, `item={(slotProps) => …}`; the default slot's fill is the children, or `children={…}`                                                               |
| forwarding, `{{ title: slots.title }}`         | `title={props.title}`, `children={props.children}`                                                                                                                    |
| `defineModel<number>("value", { default })`    | `value?` and `onValueChange?` props; a local signal while `props.value === undefined`                                                                                 |
| `value.value = x`                              | `setValue(x)`: writes the local signal and calls `props.onValueChange?.(x)`                                                                                           |
| `v-model:value={count.value}`                  | `value={count()} onValueChange={setCount}`                                                                                                                            |
| `class` and `style` on a component             | merged into its root: ``class={props.class ? `card ${props.class}` : "card"}``, `style={props.style}`                                                                 |
| `id`, `aria-*`, `onClick` on a component       | `const [, others] = splitProps(props, ["title"]);` and `{...others}` on its root, after its own attributes but a slider's `value`                                     |
| `{ label, ...rest }` and `<input {...rest}>`   | `const [, rest] = splitProps(props, ["label", "ref"]);`, `{...restAttributes(rest)}` last on the `<input>`, but for a slider's `value`                                |
| `{ label, ...rest }` and `<Control {...rest}>` | the props' rest on a child component (ADR-0136): `class` and `style` split out and merged into the root, `{...restAttributes(rest)}` on the child, its `ref` included |
| `defineOptions({ inheritAttrs: false })`       | nothing falls through but to the rest's element; the root takes the consumer's `ref`                                                                                  |
| `defineExpose({ focus })`                      | a `ref` prop, `untrack(() => props.ref?.({ focus }))`                                                                                                                 |
| `ref={field}` on a component                   | `let field: T \| null = null`, set by the `ref` callback and emptied on cleanup, as an element's                                                                      |
| `InjectionKey<Theme> = Symbol("…")`            | `export const ThemeKey = createContext<Theme>()` in the output of its module's main component                                                                         |
| `provide(ThemeKey, value)`                     | `<ThemeKey.Provider value={…}>` around the template, the value read once in `untrack` where it reads a prop                                                           |
| `inject(ThemeKey, fallback)`                   | `useContext(ThemeKey) ?? fallback`                                                                                                                                    |
| a provided ref, `provide(CountKey, count)`     | `{ get value() { return count(); } }` (`refObject`); the key is `createContext<{ readonly value: number }>()`                                                         |
| `<component is={…}>`                           | `<Dynamic component={…}>`                                                                                                                                             |

`v-model` on a form control is the control's state and Vue's event for it (`src/models.ts`):

| Control                                 | Solid                                                                                                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a text-like `<input>`                   | `value={text()}` and `onInput`                                                                                                                                            |
| a `<textarea>`                          | `value` in the browser and its text on the server (`isServer`), `onInput`, and `ref={textCaret}`                                                                          |
| a `<select>`                            | each option `selected={size() === "m"}`, and `onChange`                                                                                                                   |
| a checkbox, a radio                     | `checked={agreed()}`, `checked={plan() === "monthly"}`, and `onChange`                                                                                                    |
| checkboxes into an array                | `checked={drinks().includes("tea")}`, and `onChange` writes `toggle(drinks(), "tea", checked)`                                                                            |
| a `<select multiple>`                   | each option `selected={toppings().includes("cheese")}`, and `onChange` writes `selectedValues(select)`                                                                    |
| a number or range input, `trim`, `lazy` | `value={untrack(weight)} ref={modelText(weight, setWeight, { number: true })}`; a slider that takes what falls through ends with `value={others.value ?? untrack(level)}` |

- Reading a slot's prop creates its content again. So a slot without props that's tested (in a
  condition or an attribute), or a default slot with a fallback, is resolved once:
  `const content = children(() => props.children);`, `const title = children(() => props.title);`,
  read `content()` and `title()`, and forwarded as `children={content()}`. Where a list's row tests
  and renders it, each row resolves its own, at the start of the row's callback. A slot rendered or
  forwarded twice is read each time, as one node can be in one place only.
- A scoped slot takes a getter for each prop that reads something, and its fill reads
  `slotProps.item`, never destructured, so new props for one call update the fill's elements in
  place (ADR-0184). A getter returns its prop's declared type where TypeScript wouldn't infer it in
  the getter's body: ``get size(): RowProps["size"] { return `${width()}px`; }``. A spread in the
  props is copied as the slot is called, so a change of it renders new elements.
- A required model reads its prop alone, with no local signal.
- A text model that may be `null` or `undefined` (its type names either, or it has no initial
  value) shows no text: `value={name() ?? ""}`.
- Fallthrough reaches the root element, the root `<component is>` over tags (ADR-0119), or the root
  component, which passes it on. Solid compiles a static style declaration into the element's
  template, where no later value could remove it. So a root's own style is spread before the
  consumer's: `style={{ ...{ padding: "2px" }, ...props.style }}`. A consumer's `undefined` removes
  the root's declaration, as Vue's merge does.

  A root's static class merges with a conditional, not `cx`, so it calls no helper. A root's class
  from parts or from a spread merges through `cx`.

- A bound `<textarea>`'s `ref` callback, `textCaret`, sets its text again, so a hydrated field's
  caret is after its text, as a client render leaves it (ADR-0095).
- Solid's server writes a `<select>`'s and a `<textarea>`'s `value` as an attribute. So a `<select>`
  marks its options, in groups, lists and conditionals alike, an option without a `value` by its
  text (collapsed as the DOM collapses it). And a `<textarea>` holds its text there, a modified
  one's too.

  Options another component renders aren't the `<select>`'s to mark. Its `ref` selects them,
  `ref={(select) => selectOptions(select, size)}`, once they're rendered, as the state changes, and
  as options come and go (a `MutationObserver`). Vue's `vModelSelect` does the same in the browser.

- A single `<select>` calls `selectOptions` from its `ref` even when it marks its options, and the
  marks are then for the server. Where no option holds the state, Vue's `vModelSelect` selects none
  (`selectedIndex` -1), also once the options change, where the browser would select the first.
  `selectOptions` compares a single value as a string, as Vue's `looseEqual` does.
- A helper that needs the element (`modelText`, `selectOptions`) is called from the element's own
  `ref` callback where it has one (a template ref, an added listener), so an element has one
  `ref`: `ref={(element) => { box = element; …; modelText(name, setName, { trim: true })(element); }}`.
- `modelText` reproduces Vue's `vModelText`. The field's initial value is its `value` prop, which
  the server renders. On a slider, `value` prints after a bound `min`, `max` or `step`, since the
  browser fits it to the bounds it has when it's set (ADR-0170). The `ref` it returns writes what
  the user types, trimmed or cast as `looseToNumber` casts it, on `input` or, lazy, on `change`. It
  shows that text, trimmed or cast, once the field changes (`12.5kg` becomes `12.5`). It shows each
  new value of the state (no text for `null` or `undefined`), except where the text already reads as
  it, or while the user types in a trimmed field what it reads as trimmed.
- `solid/reactivity` (L5) reports a signal handed to a function in the component or a provider's
  value. So a provided ref is an object literal with a getter, and what's read once is read in
  `untrack`.

## Scoped styles (M4)

A component that imports a stylesheet imports the sheet `compile()` scoped for it, after its other
imports: `import "./Badge.uf.tsx.css";` (ADR-0063). The shared JSX builder prints `data-uf-<id>=""`
on each element it renders, the parent's attribute on a child's tag, and the child's `-s` on the
content filled into a child whose sheet uses `:slotted()`.

A component also takes the scope attributes of its styled parents. A root element or component that
takes what falls through takes them with it. Any other root node, a `<component is>` or each branch
of a root conditional that renders one alone (`scopeRoots`, where Vue's fallthrough reaches), takes
`{...scopeAttributes(props)}`. The shared helper reads the props' names alone, keeps the `data-uf-*`
ones, and so runs no getter.

Where the props' rest is spread on an element other than the root, the root keeps them, and
`restAttributes` leaves them out of the rest. A spread makes Solid's compiler set the element's
attributes through `spread` and `mergeProps`, and render it on the server with `ssrElement`.

What a component doesn't declare falls through (ADR-0118, `src/fallthrough.ts`). Solid passes it all
as props, so `splitProps` takes out the names the component declares (its props, events, slots and
models) and those its root merges itself. The root spreads the others after its own attributes, so a
consumer's `type="submit"` wins over its `type="button"`. Its `class` and `style` merge as before.

A slider's `value` is the one attribute after the spread, since the browser fits it to the `min`,
`max` and `step` it has when it's set, and the consumer may pass those (ADR-0172). It reads the
consumer's `value` first, `value={others.value ?? untrack(level)}`, so the consumer's still wins. A
component that declares `value` prints its model alone.

A listener of its own that Solid writes as an event prop calls the consumer's of the same event
after it, `onClick={(event) => { save(); props.onClick?.(event); }}`. Where the root has a `v-model`
of that event, its write comes before both. The prop's type is the function
Solid's union holds (`Extract<ComponentProps<"button">["onClick"], …>`). The props type takes the
root's attributes, `Omit<ComponentProps<"button">, "title" | …>`, or a root component's props,
`ComponentProps<typeof Base>`, but for the names the component declares.

A consumer's `ref` on a component that exposes nothing holds the root element. Solid's spread hands
it the element beside the root's own `ref` callback, and with `inheritAttrs: false` the root takes
it itself.

## Toolchain

The tests and tooling build, check and run Solid output through three entries:

- `@unframework.dev/target-solid/toolchain` (Node): the Vite configuration of browser and SSR
  projects (`vite-plugin-solid`, with `ssr: true` for SSR and without solid-refresh), the framework
  compile check, the type check and the lint. The compile check (L3) runs babel-preset-solid in
  `dom` and `ssr` modes. In those modes, a template a browser would parse differently is a warning,
  and a `.ts` module parses without JSX. The type check (L4) is one TypeScript 7 run over all files,
  against `tests/toolchains/solid/tsconfig.json`. The lint (L5) is oxlint with the shared baseline
  and eslint-plugin-solid as a JS plugin (`tests/toolchains/solid/output.oxlintrc.json`).
- `@unframework.dev/target-solid/toolchain/client` (browser): mounts with `render`. Its props are a
  proxy with a signal per key, which `mergeProps` reads as reactive props. The proxy holds the
  values the test passed (never a store's proxies). The entry rerenders by replacing each prop,
  removing those left out.
- `@unframework.dev/target-solid/toolchain/hydrate` (browser, L12, ADR-0095): hydrates with
  `hydrate`, from a fresh `_$HY` and an unfinished `sharedConfig`, both compiled hydratable
  (`vite("hydrate")` sets `ssr: true`). Solid throws for what it can't hydrate, and checks no
  text or attribute. `renderForHydration` is `renderToString`.
- `@unframework.dev/target-solid/toolchain/server` (Node): renders with `renderToStringAsync`, which
  waits for each `<Suspense>`. It renders with `noScripts`, so the HTML holds no `<script>` of
  resource data (ADR-0101).

`test/output.test.ts` runs L3, L4 and L5 over what the emitter writes for sources that reach every
shape above, and renders the rewritten ones on the server. `test/rewrites.browser.test.ts` mounts
them in Chromium. `test/behaviour.browser.test.ts` runs the setup's: watchers before and after the
render, one callback per synchronous run of every shape (Vue's emits for the same source,
`Coalesced`), cleanups and the hooks after them, listeners and their options and order, template
refs, lifecycle hooks, branches narrowed on state.

`test/setup.test.ts` and `test/listeners.test.ts` pin the setup's and the listeners' shapes, and the
event table against Solid's types and compiler. `test/lint-probes.ts` holds the M1 and M2 shapes L5
must accept. `test/attributes.test.ts` type-checks every binding the analyzer accepts, as the output
writes it, against Solid's JSX types. It proves that each attribute the output spreads is one those
types reject (`src/attributes.ts`).
