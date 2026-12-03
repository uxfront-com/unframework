# @unframework.dev/target-angular

The Angular 22 target of the Unframework compiler: standalone, zoneless components with inline
templates, whose host element has `display: contents` (decision D6, ADR-0010).

## Output

One `<kebab-name>.ts` file per component (plan §6), in this order: the imports from
`@angular/core`, `@angular/common` and `@angular/platform-browser`, of the children's output files, of the composables'
(`./use-toggle`, ADR-0069), of the shared helper modules in the tree's `_unframework/`
(ADR-0121) and of the values the source imports from `.ts` modules, each under a name no source
name takes; the type declarations; the module's constants the component reads, and
those they read, as written (`const GAP = sizes.sm * 2;`, ADR-0070); the application's id
counter, an injection token (`idCounter`, ADR-0095), when the component makes ids; the
injection tokens of the module's keys; the inline helpers (`refObject`, the native controls'
`toggle`, `selectedValues`, `optionText` and their model helpers where the helpers are not
shared); the slot directives; where the helpers are not shared, the pipe `innerHTML`
reads its markup through (`TrustedHtmlPipe`, ADR-0097) and the directives its listeners'
options need; the component.

- **Types.** The source's type declarations the output reads (its inputs' and outputs' types, the
  setup's annotations and code) and every exported one, copied as written and exported as the
  source exports them. An input is typed by its member's type, so a props type the source does
  not export is left out (it would be declared and never used), unless an input reads a member
  from it (below).
- **Imported types** (ADR-0067). The types the source imports, by name, where the output reads
  them: from a `.ts` module or a package as written, `import type { BadgeProps } from "./types"`,
  and from a child's output, `import Field, { type FieldProps } from "./field"`. The output of the
  module's main component also writes the module's type exports, in source order among its
  types (ADR-0068): `export type { Tone } from "./types"`, and an exported type no component
  reaches.
- **Inputs.** Every prop is a public signal input, whether the template reads it or not (a
  prop is the component's API, and Angular reports a value for an undeclared input):
  `input.required<T>()` when required, `input<T>()` when optional, and
  `input<T, T | undefined>(default, { transform })` with a default, whose transform is
  `(value) => (value === undefined ? default : value)`: an explicit `undefined` takes the
  default, as JavaScript's destructuring does, and `null` stays a value. A member another
  declaration declares (inherited, intersected, picked or imported) is written in that file's
  names, so its input reads it from the props type by indexed access (ADR-0067):
  `input.required<BadgeProps["label"]>()`, and with a default
  `input<Exclude<BadgeProps["tone"], undefined>, BadgeProps["tone"]>(…)`.
- **Generic components** (ADR-0068). A generic component is a generic class,
  `export default class List<T extends Item = Item>`, its constraints and defaults as written,
  whose type parameters ngtsc infers from a consumer's inputs. A select's `v-model` of a state of
  such a type takes the chosen value through the template's own cast,
  `this.value.set($any(valueField.value))`, since a template writes no `as`.
- **Outputs.** Every event `defineEmits` declares is a public `output()` of its name (ADR-0012),
  or, for a name angular-eslint's `no-output-native` knows as a native DOM event, `uf` and the name
  in PascalCase (`change` → `ufChange`, ADR-0056), which the native event bubbling out of the
  component through its host cannot reach (`src/outputs.ts`):
  an `output()` emits one value, so the payload is nothing for an event without members
  (`output<void>()`, `emit()`), the value for one required member (`output<number>()`), and the
  named tuple of exactly the arguments given otherwise (`output<[path: string, note?: string]>()`,
  `emit([path])`), which the mount adapter spreads back (ADR-0047). The output keeps the event's
  name, which is the component's API, also where a setup binding has it (`function save() {
  emit("save") }`): the class's own member takes another name instead (`src/plan.ts`,
  `withOutputNames`), `onSave` for a local function, `fieldElement` for a template ref and
  `currentPage` for any other value, since angular-eslint's `no-output-rename` rejects an alias.
- **Template.** One `@let name = this.name();` per signal the template reads (an input, a
  state, a derived value, a setup-once constant: props first, then the setup's in source order),
  then the markup of the Angular dialect (`@unframework.dev/codegen`'s `angularDialect`): `{{ }}`,
  `@if`/`@for`, `[attr.x]` bindings, a static `class` beside one `[class]`, a static `style`
  beside `[style.x]`, `#name` for a template ref. The template reads signals through those
  variables because Angular's type checker narrows a template variable as TypeScript narrows a
  local, but never a signal call, so every expression type-checks as it does in the source. A
  `track` expression may read only its item, `$index` and the component's members, so a signal
  a key reads is read there as `this.label()`. Constants, ids and methods are members, read by
  name.
- **Members.** A template sees only its component's members. So each allowed global the template
  reads (`Math`, `String`) is a `protected readonly` member of the same name. So is each module
  value the template reads, a constant or an import: `protected readonly SIZES = SIZES;`. Class
  code reads a module value by its module name (ADR-0070). Where an output, the `class` and
  `style` inputs or a slot's query takes that name, the template's member takes another
  (`currentSave`). A template statement that calls a module's function is `void`
  (`(click)="void track('z')"`), since nothing here says what it returns. A member the template
  uses is `protected`; one only the class uses is `private`.
- **Names.** Angular's compiler accepts a signal input only in a class whose decorator is
  imported as `Component`, so a component named `Component` takes the class name `Component_1`
  and is exported under its own; an import a source name takes is imported under another name
  (`input as input_1`).

### The setup (ADR-0045 to ADR-0049)

The class declares the setup's bindings as members, in source order (`src/members.ts`); class
code reads each through `this.` (`src/rules.ts`): a signal by calling it, a template ref's
element as `this.field()?.nativeElement`. The source's template ref value is `T | null`, so a read
that keeps, passes, returns or compares the element is `this.field()?.nativeElement ?? null`; one
that only tests it, asserts it or reads through it (`.focus()`) needs no `?? null`.

TypeScript narrows a ref's value and a prop where a condition shows it present (`if
(selected.value) emit("select", selected.value)`), but never a call, which is how the class reads
both. So each read the analyzer marks narrowed (`BindingReference.narrowed`, ADR-0046) asserts its
path present (`src/narrowing.ts`): `this.selected()!`, `this.draft().email!` for a member path,
and `this.field()!.nativeElement` for a template ref (inside `?.nativeElement` the assertion would
leave the chain optional). A template statement asserts a state's read so too (`this.selected()!`);
the template itself, which reads through `@let`, and a template statement's input need none.

| Source                                    | Angular output                                                                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `const count = ref(0)`                    | `signal(0)`; `ref<T>()` is `signal<T \| undefined>(undefined)`                                                                 |
| `ref(initial)` reading an input           | `linkedSignal(() => untracked(() => this.initial()))`, read once in `ngOnInit`                                                 |
| `count.value = x`, `count.value++`        | `this.count.set(x)`, `this.count.update((count) => count + 1)`; `+= value` reading a local or a field: `set(this.count() + …)` |
| `const total = computed(() => …)`         | `computed(() => …)`                                                                                                            |
| `const label = …` reading an input        | `computed(() => untracked(() => …))`, read once in `ngOnInit` (setup-once)                                                     |
| `const rates = …`                         | a `readonly` field                                                                                                             |
| `let timer: T`                            | a field: `private timer: T \| undefined;`, `private refreshes = 0;`                                                            |
| `let remaining = limit` (an input)        | `private remaining!: number;`, assigned in `ngOnInit` (below)                                                                  |
| `const input = useTemplateRef<T>()`       | `viewChild<ElementRef<T>>("input")`, with `#input` on the element                                                              |
| `const id = useId()`                      | `` `uf-id-<component>-${inject(idCounter).next++}` ``: a counter per application (emulated, `use-id`)                          |
| `function save()`, arrow `const`          | a method; one passed as a value (`setTimeout(tick, 100)`) an arrow field, which keeps `this`, declared before the other fields |
| `const { on, toggle } = useToggle(false)` | `protected readonly toggle_1 = useToggle(false)`, read as `this.toggle_1.on()` and `@let on = this.toggle_1.on();` (below)     |
| `emit("change", value)`                   | `this.change.emit(value)`, by the payload rule                                                                                 |
| `nextTick()`                              | `this.nextTick()`, a private method that renders in a microtask with `ApplicationRef.tick()` (emulated, `next-tick`)           |
| `if (isDev) { … }`                        | `if (typeof ngDevMode === "undefined" \|\| ngDevMode) { … }`, at the top level in `ngOnInit` (ADR-0117)                        |
| `watch(source, callback, options)`        | an `effect()` created in `ngOnInit`; `afterRenderEffect()` with `flush: "post"` (below)                                        |
| `watchEffect(effect)`                     | `afterRenderEffect(effect)` in the constructor: after the render, in the browser only                                          |
| `onMounted(callback)`                     | `afterNextRender(callback)` in the constructor: in the browser, once the view is in the document                               |
| `onUnmounted(callback)`                   | in `ngOnDestroy`, in the browser only                                                                                          |
| `const user = await loadUser(id)`         | `protected user!: …;`, assigned in `ngOnInit` inside `PendingTasks.run`, the template behind `@if (resolved())` (below)        |

A watcher is created in `ngOnInit`, once the inputs are set, so the source's value at creation is
known and typed: `let lastCount = currentCount();`. Its source goes through a `computed`
(`const currentCount = computed(() => this.count())`), whose value changes only when it differs
(`Object.is`; an array of sources compares each element), so the effect runs again only when the
source changed, and Angular's `onCleanup` runs only before the next callback and on destruction,
as Vue's does. An input or a `computed` is watched as it is. The effect's first run only records
the value (`if (Object.is(value, lastCount)) return;`), or, with `immediate`, runs the callback
in the browser (`if (!isPlatformBrowser(this.platformId)) return;`). The callback runs
`untracked`; an async callback is `untracked(async () => …)`, whose promise nothing awaits. An
array of sources is `computed(() => [a, b] satisfies [unknown, unknown], …)`, one new array only
when a source changed, compared by identity: `satisfies` types the literal as a mutable tuple
(`[number, string]`), so the callback reads, destructures and passes on its values as Vue types
them, and gets the last array again as its previous values, as Vue hands it. An immediate
watcher's first previous values are `[]`, typed as Vue types them, each value or `undefined`
(`as [(typeof lastValues)[0] | undefined, …]`). An async `watchEffect`
runs as a floating async function inside the effect (`void (async () => { … })();`), so its reads
before its first `await` are tracked. Effects run during change detection, which zoneless Angular
schedules as a macrotask: the writes of one handler run a watcher once, and writes on both sides of
an `await` may run it once or twice (the semantics contract allows both).

A field initializer runs while the class constructs, before Angular sets any input. So a setup
`let` whose initial value reads an input, a seeded state or constant, a derived value or another
such `let` is declared without one and assigned in `ngOnInit`, in source order with the seeded
values: `private remaining!: number;` and `this.remaining = this.limit();`, definitely assigned
(`!`) whatever its type, since `ngOnInit` assigns it before any code reads it. Its type is its
annotation, or the type TypeScript gives the `let` where the value's text makes it certain
(`src/seeded.ts`: literals widened, operators by their operands as in `step * 2`,
`note ?? "none"` and `a ? "x" : "y"`, `.length`, the string, number and array methods whose
result the receiver fixes, the pure globals' results, and reads of a prop or of a member whose
type is known so); otherwise, as a last resort, a private method computes the value, and the field
is typed by it (`ReturnType<typeof this.initialFound>`), since a target reads no type oracle.

A local function code passes as a value is an arrow field, declared before every other field of
the setup: a field initializer runs while the class constructs, in field order, and an initial
value that calls a function which passes it on (`names.toSorted(compare)`) finds it there, as the
source finds its hoisted function.

Angular destroys a component's outputs before its view effects and its `DestroyRef` callbacks
(an emit then is NG0953 and lost), while Vue stops a watcher and runs `onUnmounted` while the
component still emits. So a watcher or a `watchEffect` with an `onCleanup` keeps its
`EffectRef`/`AfterRenderRef` in a member, and `ngOnDestroy`, which runs first, destroys it
(running the cleanup), then runs the `onUnmounted` callbacks, each in turn: one whose body
returns runs in a function of its own (`(() => { … })();`), so its `return` ends it and not
`ngOnDestroy`. A callback the class runs (a hook, an effect, a watcher's) returns no value, as
none is read: its `return x;` keeps only what `x` changes.

An async setup (ADR-0101) goes on in `ngOnInit`, where the inputs are set, inside
`this.pendingTasks.run(async () => { … })`: the server's render waits for the application to be
stable, which a pending task holds off, and so does every settle of the harness. Each awaited
binding is a field `ngOnInit` assigns, `protected user!: User;` with its annotation, or typed by
what the promise resolves to through a private method that makes it,
`Awaited<ReturnType<typeof this.initialUser>>` and `this.user = await this.initialUser();`. After
the awaits, `if (this.destroyRef.destroyed) return;` ends a setup whose component went while it
waited, then `ngOnInit`'s other code runs (the seeded reads, the watchers, and every hook and
`watchEffect`, registered there with `{ injector }`), then `this.resolved.set(true)`. What reads an
awaited binding is deferred as what reads an input is: a state is `linkedSignal`, a constant a
setup-once `computed`, a `let` assigned in `ngOnInit`, a composable's call made there. The
template, its `@let`s included, sits in `@if (resolved()) { … }`, which renders nothing but its
anchor comment until then; on a hydrated page Angular keeps the server's view of the `@if` and
claims it once `resolved` is set. `ngOnDestroy` runs the `onUnmounted` hooks only
`if (this.resolved())`. `PendingTasks.run` is a developer preview; `add()` with `finally` is its
stable form, and the target uses `run`, which reports a rejection to the `ErrorHandler`.

### Composables (ADR-0069)

A `.uf.ts` module's composable is its own module, `use-toggle.ts` (`src/composable.ts`). It is an
exported function that needs an injection context, as Angular's own `inject` functions do. Its
parameters and type parameters are as written.

Its setup is the function's body, in source order, and each binding is a local:

- A state is `signal(initial)`. It is read as `on()` and written through `set`. It is returned as
  `on.asReadonly()`, since a caller never writes it (UF2036).
- A derived value is `computed`.
- A constant, a `let` and a function are as written. A getter argument is called, and a callback
  argument is called as the source calls it.
- `watch` is an `effect()` over a `computed` of its source, as a component's is. Its first run
  records the value: the composable may run before the caller's inputs are set, and a getter
  argument may read one.
- `watchEffect` is an `afterRenderEffect`, and `onMounted` is `afterNextRender`.
- `onUnmounted` is `inject(DestroyRef).onDestroy(…)`, registered in the browser only.

The module imports what it uses from Angular, the types its parameters and setup name, and the
values and constants it reads of its own module, as a component does.

A caller holds each call's result in a member named for the composable: `useMediaQuery` gives
`mediaQuery`. The name skips every name the class declares, the `class` and `style` inputs
included. So `useToggle` gives `toggle_1` where the call destructures a `toggle`. Class code reads
a returned ref as `this.mediaQuery.matches()`, and the template reads it through a `@let`. A
returned function or constant is read as `mediaQuery.update()`. A template statement that calls a
returned function is `void` (`(click)="void toggle_1.toggle()"`). The API says only whether the
function is async, and Angular prevents the default on `false`.

Where the call runs keeps its order among the caller's hooks and effects, in source order
(`src/plan.ts`, `CallPlacement`):

- By default, a field initializer.
- The constructor, for a composable with effects that comes after a hook or an effect the
  constructor registers (`afterNextRender`, `afterRenderEffect`).
- `ngOnInit`, where a value or a getter argument reads an input, or reads what reads one. The
  composable reads a value, and may call a getter, while it sets up, and an input is set only
  then. A callback runs only from client code (UF2035), so it doesn't count.
- `ngOnInit` too, for a composable with effects that comes after a watcher, which `ngOnInit`
  creates, or after another such call.

A call in `ngOnInit` runs through `runInInjectionContext`, in the composable's own injector where it
has effects (below), or the component's. Once a call with effects runs in `ngOnInit`, the caller's
later `onMounted` hooks and `watchEffect`s are registered there after it, with
`{ injector: this.injector }`, rather than in the constructor before it
(`semantics/composable-effect-order`).

A call in the constructor or in `ngOnInit` is a private method's, `createTracked()`. The holder is
typed `ReturnType<typeof this.createTracked>`, so a generic composable keeps the type the call
infers.

A composable with effects runs in an injector of its own,
`Injector.create({ providers: [], parent: this.injector })`. `ngOnDestroy` destroys it where the
call sits among the component's `onUnmounted` hooks. Its `DestroyRef` is that injector, so the
composable's teardown runs then.

The component's own `DestroyRef` would run too late. It runs only once Angular has removed the
parent's listeners of the component's outputs, so a callback the teardown calls could no longer
emit to the parent (`semantics/composable-unmount-order`). The injector reads its view through its
parent, so the composable's effects stay the component's view effects.

### Composition (ADR-0053 to ADR-0056)

| Source                                          | Angular output                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import Field from "./Field.uf.tsx"`, `<Field>` | `import Field from "./field"`, `imports: [Field]`, `<uf-field>`; a component that renders itself uses its own selector; two children of one name, or two children's slots of one directive attribute, are UF1104; a prop, model, event or exposed function whose Angular name another member, input or output takes is UF2003 |
| `label="Name"`, `tone={tone.value}`             | `[label]="'Name'"`, `[tone]="tone"`: a static prop is bound too, so the host keeps no attribute                                                                                                                                                                                                                               |
| `onClear={clear}`                               | `(clear)="clear($event)"`, the payload spread by the tuple rule; any other handler a method (`onPickedURL($event)`)                                                                                                                                                                                                           |
| `{slots.default?.()}`, with fallback            | `<ng-content />`, `<ng-content>fallback</ng-content>`, and a `repeated` one, `@if (this.defaultTemplate(); as template) { <ng-container [ngTemplateOutlet]="template" /> } @else { fallback }` (ADR-0126)                                                                                                                     |
| `{slots.title?.()}`, `{slots.item?.({ item })}` | `@if (this.itemTemplate(); as template) { <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="…" /> }`, the alias a name the context reads none of                                                                                                                                                         |
| `defineSlots<…>()`                              | a directive per named or scoped slot, `ng-template[ufListItem]`, with `ngTemplateContextGuard`, read by `contentChild`, and exported as `ListItem` even where an import takes that name                                                                                                                                       |
| a fill, `{{ item: ({ item }) => … }}`           | `<ng-template ufListItem let-item="item">`, its directive in `imports`                                                                                                                                                                                                                                                        |
| `slots.title` as a condition                    | `this.titleTemplate()`, read from the class past any template variable                                                                                                                                                                                                                                                        |
| `defineModel("value", { default: 0 })`          | `readonly value = model<number>(0)`, read and written as a signal; `model<number>(0, { alias: "value" })` where its binding has another name                                                                                                                                                                                  |
| `v-model:value={cups.value}`                    | `[(value)]="this.cups"`, on the signal                                                                                                                                                                                                                                                                                        |
| `v-model` on a control                          | `#nameField [value]="this.name()" (input)="this.name.set(nameField.value)"`, `[checked]` and `(change)` for a box, `[selected]` on a select's options, and a bound `<textarea>` the `TextCaret` directive, which puts a hydrated field's caret after its text (ADR-0095)                                                      |
| `class` and `style` on a component              | `[class]`, `[style]`: the child's `class` and `style` inputs, merged into its root; the host clears both; any other attribute and DOM listener in `[ufAttributes]` and `[ufListeners]` (ADR-0118)                                                                                                                             |
| `defineExpose({ focus })`, `ref={search}`       | `focus` public; `viewChild<{ focus(): void }>("search")`, read as `this.search()?.focus()`                                                                                                                                                                                                                                    |
| `export const LocaleKey: InjectionKey<T>`       | `export const LocaleKey = new InjectionToken<T>("…")` in the module's main component's file                                                                                                                                                                                                                                   |
| `provide(LocaleKey, locale)`                    | `providers: [{ provide: LocaleKey, useFactory: () => inject(LocaleProvider).locale() }]`; `useValue` for a constant                                                                                                                                                                                                           |
| `inject(LocaleKey, "en")`                       | `computed(() => untracked(() => this.injector.get(LocaleKey, null, { optional: true, skipSelf: true }) ?? "en"))`                                                                                                                                                                                                             |
| `<component is={nested.value ? "h3" : "h2"}>`   | `@switch (nested ? 'h3' : 'h2') { @case ('h2') { <h2>…</h2> } … }`; a component candidate is matched by its name                                                                                                                                                                                                              |

- **Slots.** The default slot without props is `<ng-content>`, unless the component may render it
  more than once at a time (its declaration's `repeated`, ADR-0126); every other slot, and that
  one, is a directive the file exports, `<Component><Slot>` with the selector `ng-template[uf<Component><Slot>]`, whose
  context guard types the consumer's `let-` variables (its props by name, and whole as
  `$implicit`; a prop no template variable can read, `"data-id"`, also as `dataId`). A slot without
  props has an empty context, so a `let-` variable on its template is an error. The template
  ends with `<ng-content select="[ufListItem]" />` per directive, so a slot's template never counts
  as the default slot's content. A forwarded named slot re-declares the child's template under
  `@if (this.titleTemplate(); as template)`. Angular projects a parent's content into one
  `<ng-content>` only, so where the default slot renders in more than one place, one at a time
  (each `@case` of a `<component is>`, or each branch of a conditional), the template declares it
  once, in `<ng-template #defaultSlot>`, and each place renders it with `ngTemplateOutlet`. A
  place whose fallback differs from the others', or reads a name a conditional narrows, declares
  it in an `<ng-template>` of its own and passes it as the context (ADR-0124, ADR-0125). A
  `repeated` default slot renders in each place from its directive's template, under
  `@if (this.defaultTemplate(); as template)`, and a parent fills a child's `repeated` default slot
  with `<ng-template uf<Child>Default>`, so a hand-written consumer passes its content in that
  template too (ADR-0126).
- **Models.** A text field, a text area and a select write the state through a template variable
  of the control, which types its value. Vue's `vModelText` (trim, lazy, a number's cast) goes
  through `modelText`, which keeps the field's own text where it already means the value
  (`12.5kg` for `12.5`), and `writeModelText`; a checkbox group through `toggle`; a multiple select
  through `selectedValues`. Each option of a select binds `[selected]` from its own value (bound,
  static, or its text stripped and collapsed as the browser does, through `optionText` when it
  holds an interpolation), wherever it sits: in a list, a conditional or an `<optgroup>`. On the
  server, whose DOM has no selectedness, it binds `[defaultSelected]` too (`onServer`), so the
  server HTML marks the option. Vue's `vModel*` directives listen before the element's own
  listeners, so the model's write runs first in the element's one template listener of its event,
  ahead of an author's listener there, a `once` or `passive` one included (a capture listener runs
  before the bubble phase at its target, on Vue too, and keeps its directive).
- **Fallthrough.** A component whose root is an element, a component or a `<component is>` over
  tags (ADR-0119, in each `@case`), and that does not set
  `inheritAttrs: false`, declares `class` and `style` inputs and merges them into its root: the
  class among its parts, the style in one map after the root's own, so a property the consumer
  leaves `undefined` removes the root's, as Vue's merge does. The host clears both with
  `[attr.class]` and `[attr.style]` bindings, keeping only `display: contents`. Its other
  attributes and DOM listeners a consumer passes arrive in two more inputs, `ufAttributes` and
  `ufListeners`, which the `Fallthrough` directive on its fallthrough element (its root, or the
  element that spreads the props' rest) sets through `Renderer2`, the consumer's value winning
  and the root's own listener running first (ADR-0118). The directive and the listeners' types
  are shared helper modules (ADR-0121). A ref on a component that exposes nothing
  reads its `ufElement`, a `viewChild` of its root, which a root component forwards.
- **What passes on to a root component (ADR-0130).** A prop, a model or an event the root
  component declares is an input, a model or an output of the component's own, typed through the
  root component's class (`ReturnType<Base["tone"]>`) and bound on it. A held prop, which the
  component or its root component sets itself, is boxed, `{ value }`, so a consumer's `undefined`
  still wins, and crosses a component that only passes it on in the reserved `ufPassed` record.
  `ufPassed` joins `ufAttributes`, `ufListeners` and `ufElement` as names UF2003 reserves.
- **Context.** An injected value is read once the inputs are set, from the injector the class
  holds: a consumer projected into its provider is created before the provider's inputs are set,
  which a provided value may read (NG0950). A key of a ref (`InjectionKey<Ref<number>>`) holds
  `{ readonly value: number }`, which `refObject` makes from the provided signal. Members a
  provider's factory reads are public.

### Listeners (ADR-0047)

Angular's template statements are not JavaScript functions (no block bodies, no `++`, a signal
is written through `set`), so a listener is (`src/listeners.ts`):

- `(click)="save()"`, `(keydown)="recordKey($event)"`: a setup function by name, with `$event`
  when its first parameter is the event.
- `(click)="select(task.id)"`, `(click)="share.emit([path])"`: an inline handler that is one call
  of a setup function or of `emit`, with arguments the template reads as the source does
  (literals, inputs, constants, a list's item and index, the event as `$event`). A handler that
  reads a list's item is always one (UF3029): the `@for` declares and types the item. So is one
  that reads a prop a condition around it tests, when Angular's expressions can hold its
  arguments (`record('thank ' + organiser.name)`, `save({ ...owner, name: owner.name })`, as
  Angular 22 reads spreads): the template keeps the prop narrowed. A state
  an argument reads is read from the class (`this.selected()`), and declares no `@let`.
- In both, a call of a function that may return a value drops it (`void toggle()`,
  `void moveFrom(row, $event)`): Angular calls `preventDefault()` when a listener's value is
  `false`, and every other target drops a handler's value.
- `(click)="onAddOne()"`: any other inline handler moves to a `protected` method named `on` and
  what its element says it is (its static `aria-label` or its text, for a click; a form
  control's `name` and the event; or the event alone), its event parameter annotated with its
  event's DOM interface when the source leaves it to the JSX types. The method returns nothing:
  an expression body becomes a statement (`a && b()` is `if (a) b();`, `a || b()` is
  `if (!a) b();`, `c ? x() : y()` an `if`/`else`), and a block body's `return false;` is
  `return;`, `return save();` is `this.save(); return;` (a value would prevent the event, and a
  value on some paths only fails `noImplicitReturns`). Only what changes something stays
  (`src/statements.ts`): a read of a signal (`this.count()`) is no change, so `return
  count.value > 0;` is `return;`, and a branch or a side that changes nothing goes (`c ? save() :
  false` is `if (c) this.save();`).
- `(ufClickCapture)="record('capture')"`: a listener with an option. Templates have no syntax for
  one, so the file declares an exported attribute directive per event and option
  (`[ufClickCapture]`, `[ufClickOnce]`, `[ufWheelPassive]`, emulated), which listens to its element
  through `Renderer2.listen(element, "click", …, { capture: true })`, re-emits the event through an
  output of its selector's name, and stops listening when its element goes. Being a directive, it
  works in `@if` and `@for` blocks; Angular's template type checker imports it (NG3004 for one
  that is not exported).
- `(click)="bump(); void (once(clickOnce, $event) && started.emit(count))"`: the listeners of one
  element and event in the bubble phase, when there are two or three (a plain one beside a
  `once` or a `passive` one). A directive listens when its element is created, before the
  template's own listeners, so they would not run in their attributes' order: one template
  listener chains their statements in that order, each written as it would be alone, so the
  template keeps typing a list's item and narrowing what a condition narrows. A `once` listener
  runs under a guard, `once(clickOnce, $event) && …`: a `protected` method that marks the element
  in a `WeakSet<EventTarget>` per event and tells whether it ran there before, as `{ once: true }`
  removes a listener from its own element only (each row of a list runs its own once). A
  `passive` listener joins them: the element has a listener that is not passive, so scrolling
  waits either way (the analyzer rejects `preventDefault()` in a passive listener). The chain's
  last statement is `void` when it may have a value. Within one listener, an async listener's
  continuation runs after the later listeners' synchronous code, where the browser may run it
  between two listeners of a person's input; an error thrown by one stops the later ones.
- An event named after a JavaScript reserved word (`delete`) is emitted from a template statement
  through `this.` (`this.delete.emit(id)`), which reads it as a member.

Handlers run synchronously during dispatch, so `preventDefault()` and `stopPropagation()` work as
written; listeners keep DOM semantics (`change` on commit, `focus` and `blur` without bubbling).

### Scoped styles (M4)

A component that imports a stylesheet names the sheet `compile()` scoped for it in its metadata,
`styleUrl: "./Badge.uf.tsx.css"`, with `encapsulation: ViewEncapsulation.None`, since the sheet is
scoped already (ADR-0063). The shared markup printer writes `data-uf-<id>=""` on each element, the
parent's attribute on a child's tag, and the child's `-s` on the content filled into a child whose
sheet uses `:slotted()`, through `<ng-content>` and `ng-template` slots alike. The parent's
attribute lands on the child's host, which must keep only `display: contents`, and a template
cannot write an attribute whose name it does not know. So each root node of a component binds an
shared attribute directive to its host, `[ufScope]="this.host"` (`ScopeAttributes`, with the host
in a protected `host` member): in `ngOnInit` it takes the host's `data-uf-*` attributes off it,
keeps their names in its module's `WeakMap` for a root that renders later, and sets them on its
node. The map is keyed by the host, which only its own component's roots read, so one map serves
the tree (ADR-0121, R2).
Its root nodes are those Vue's fallthrough reaches (`scopeRoots`): the root element, component or
each candidate of a root `<component is>`, or each branch of a root conditional that renders one
alone. A root component's own root directive runs after this one has set them on its host, so they
pass through it. A root Angular binds nothing on (`{{` in an attribute, ADR-0037) takes none, and a
binding on or inside a `<component is>`'s `@case` that Angular binds nothing on is UF1002. The
root still renders inside its host, which selectors see: a parent's rule that reaches it through
a combinator or a structural pseudo-class (`>`, `+`, `:first-child`, …) matches the host's place.
So `child-root-scope` is unsupported (UF4003, info), reported at the first child a styled
component renders.

Angular adds a sheet to the page as its component first renders, a parent's before its children's,
where the other targets load sheets in import order: `sheet-order` is unsupported (UF4002, info),
reported at a component's first stylesheet import.

### Capabilities

Native: everything but `event-capture`, `event-once` and `event-passive` (emulated, the directives
above, helper `uf<Event><Option>`), `use-id` (emulated, `idCounter`), `next-tick` (emulated,
`nextTick`), `class-binding` (emulated, `classNames`, for a class part that may be an array or an
object), `style-binding` (emulated, `styleObject`, for a style bound to a value that a merge
spreads; ADR-0065), `raw-html` (emulated, `TrustedHtmlPipe`, a pure pipe that marks `innerHTML`'s
markup trusted, so Angular's sanitizer keeps it as written; ADR-0097) and composition's cells that ADR-0056 decides: `named-slot`, `scoped-slot` and
`slot-forwarding` (emulated, the slot directives `uf<Component><Slot>`), `model-array`
(`toggle`), `model-modifiers` (`modelText`), `fallthrough` (the shared `Fallthrough` directive), `expose` (`ufElement`, where a component exposes nothing), `reactive-context`
(`refObject`) and `dynamic-component` (`@switch`), all emulated, `default-slot-presence` and
`contextual-root`, unsupported (UF4001, errors), `child-root-scope` and `sheet-order`,
unsupported (UF4003 and UF4002, info), and `generic-slot-props`, unsupported (UF4004, info): slot
directives cannot infer a component's type parameter, so a scoped slot's context takes its
constraint (ADR-0068), or `any` for a parameter without one, as ngtsc types a generic context it
cannot infer. Where an unsupported cell is reported, the
output still compiles: default-slot presence reads `true`, and the forwarded default slot
re-projects `<ng-content />`.

`directive` is emulated (ADR-0099): a standalone attribute directive, `VFocusTrap` in `v-focus-trap.ts` for a `.uf.ts` module's, bound as `[vFocusTrap]` and in the component's `imports`, whose `afterRenderEffect` passes the value to an inline `runDirective` and whose `DestroyRef` stops it. The helper runs the hooks as a `MutationObserver` sees the element come into the document and leave it, since Angular creates projected content before a child puts it there, and queues them through a shared `queueHook`, which runs them in Vue's order.

`transition` is emulated (ADR-0100): a `<Transition>`'s element takes an inline directive, `Transition`, bound as `[ufTransition]="'fade'"`, and a conditional child sits in `<ng-container [ufTransitionRegion]="…">`, whose inline directive, `TransitionRegion`, is created with the transition and holds the branch shown. The element's directive runs Vue's enter classes once its region has rendered, or with `appear`, and the leave through `(animate.leave)`'s function form, which holds the element's removal until the leave ends. Angular runs that function too when a view around the element goes, so the directive lets the element go at once while its region still shows its branch.

`teleport` is emulated (ADR-0098): an `<ng-template ufTeleport>` whose inline directive, `Teleport`, creates its view in its own view container once the application has rendered and moves the view's nodes into `to`. A render's teleports mount in the document's order, and a root teleport takes its parents' scope attributes off the host.

The shared helpers are modules of their own in the tree's `_unframework/` (ADR-0121), put
through `EmitContext.helper` and printed by `src/shared.ts`: `ScopeAttributes.ts`,
`TextCaret.ts`, `TrustedHtmlPipe.ts`, `styleObject.ts`, `modelText.ts`, `writeModelText.ts`,
`looseToNumber.ts`, `queueHook.ts`, `Fallthrough.ts`, `Listeners.ts` and one module for each
event and option a listener uses, such as `ClickCapture.ts`. Each imports Angular by its own
names, so its text depends only on the helper, and a helper that calls another imports it as its
sibling (`./looseToNumber`). `Listeners.ts` holds the types of the fallthrough listeners' record,
`Listeners` and, for an SVG element, `SvgListeners`, which a component imports with
`import type`, and which `Fallthrough`'s input takes either of.

A component imports each without the extension, `import { ScopeAttributes } from
"./_unframework/ScopeAttributes"`, under one name in every component of a source, and lists a
directive or a pipe in its `imports`. `Transition` and `TransitionRegion` stay inline: the
directive finds its region through `inject`, which looks through every ancestor's injector,
across component hosts, so a shared region class would let a child's transition read its
parent's region (R2). The directive runner, `Teleport`, `idCounter` and the short helpers stay
inline too. A context without `helper` gets every helper printed inline, as before.

Inline content on either side of a child component's host reads with a space in the accessible
name: Chrome adds one at every `display: contents` element, so Angular reads `Build passing` where
the other targets read `Buildpassing`. `harness/quarantine/angular.ts` lists the cells until M3's
follow-up on Angular's host settles the difference.

## Toolchain

Tests and tooling build, check and run the Angular output through three subpaths:

- `@unframework.dev/target-angular/toolchain` (Node): the `toolchain` the harness drives.
  - `vite("browser" | "ssr", context)`: Angular's AOT compiler (ngtsc, strict templates) for
    the unframework plugin's virtual `X.uf.tsx.ts` modules and its modules of composables,
    `X.uf.ts.ts`, which a component's program reads so its template is checked against the
    composable's types (ADR-0069), and for the shared helper modules it serves,
    `_unframework/angular/ScopeAttributes.ts`, which a component's program reads too and which compile
    ahead of time on their own (ADR-0121), Analog with `jit: false`, and the
    Angular linker, over the pre-bundled framework in the browser and over the packages the SSR
    module graph inlines on the server, so no JIT compiler runs.
  - `frameworkCompile(files, context)` (L3) and `typecheck(files, context)` (L4): one ngtsc
    program over every file, reported per file. ngtsc type-checks as it compiles, so L3, L4 and
    the Vite path add `context.declarations` to their programs: the declarations of the modules
    no package types, such as a styling engine's virtual modules (ADR-0064).
  - `frameworkEmit(files, context)` (L15, ADR-0078): each file's JavaScript from one ngtsc
    program, AOT only, for the harness to bundle and measure.
  - `lint(files, context)` (L5, ADR-0042): oxlint's shared baseline over the TypeScript, and
    ESLint with angular-eslint over the file and its inline template.
    `@angular-eslint/no-output-native` is on: an output named like a native event takes the `uf`
    prefix (ADR-0056).
- `@unframework.dev/target-angular/toolchain/client`: the browser mount adapter (`createApplication`
  and `createComponent`, zoneless, settled with `whenStable`). `rerender(props)` sets each new
  prop with `setInput`, and `setInput(name, undefined)` for a prop the new props leave out,
  since Angular cannot unset an input (ADR-0043). The test's listeners are bound to the outputs
  of their events (`outputBinding`, `ufChange` for `change`), and each payload is given back by
  its event's shape.
- `@unframework.dev/target-angular/toolchain/hydrate`: the hydrate adapter (L12, ADR-0095), which
  moves the hydration marker and the `ng-state` script into `<body>`, then creates the component on
  the server's host with `provideClientHydration()`, and reports NG05xx as mismatches.
  `renderForHydration` adds `provideClientHydration()` and `provideServerRendering()`, and renders
  one at a time.
- `@unframework.dev/target-angular/toolchain/server`: the SSR renderer (`renderApplication`), which
  returns the component's HTML only. It runs on the `ssr` Vite configuration, which links
  Angular's packages as they load.

Angular's compiler stack runs on TypeScript 6, while this repository runs TypeScript 7, so it is
never a dependency of this package. The toolchain loads `@angular/compiler-cli`, `@angular/build`,
`@analogjs/vite-plugin-angular` and TypeScript 6 from `context.toolchainDir`, which must have
them in its `node_modules` (in this repository, `tests/toolchains/angular`), together with a
`tsconfig.json` for the type check.

## Tests

`pnpm test` runs three projects: `unit` (Node: the emitter, L3 to L5 over the corpus and
`test/lint-probes.ts`'s shapes, the adapter on domino), `ssr` (the server renderer on the SSR
configuration, effects kept off the server) and `browser` (Chromium: the corpus's components as
this target emits them now, served by `test/corpus-plugin.ts` and mounted by the adapter, judged
on the semantics contract: reads after writes, watch timing, previous values and cleanups,
lifecycle, listener options, emits). The `composable` test compiles the composable and shared-module
cases through `compile()`, from `tests/integration/cases/` (`../codegen/test/composable-cases.ts`),
and runs L3 to L5 on their outputs.
