# @unframework.dev/analyzer

Passes P2 (analyze) and P3 (lower) of the Unframework compiler (plan §5.1):

- `analyze(parsed)` checks a parsed `.uf.tsx` module and lowers each component's returned JSX into
  the portable IR, or a `.uf.ts` module and its composables (ADR-0069). It reports every construct
  it cannot lower as a diagnostic, and never copies code through unanalysed (P2). It never throws. A syntax error stops it. Any other module-level
  error (an import, a top-level declaration) drops every component, which are still checked, so
  that fixing it reveals nothing new; an error in a component drops that component only.
- JSX text means what every JSX implementation agrees it means. Babel (Vue's and Solid's JSX)
  decodes character references and then trims lines; TypeScript, oxc (the React target's JSX)
  and esbuild trim the raw lines first, also trimming Unicode whitespace, and split them at U+2028
  and U+2029. `readJsxText` and `readJsxAttribute` read text and attribute strings by Babel's
  rules and find every place the others disagree, which the analyzer reports (UF3009) instead
  of choosing one, with a fix that keeps Babel's reading wherever applying every fix of the text
  reveals nothing new; `decodeJsx` decodes references. The tests check this against Babel, oxc
  and esbuild themselves. JSX decodes only XHTML's named references: a name only HTML decodes
  (`&check;`) renders as written on every target, which is a warning (UF3011).
- Markup is HTML, or SVG inside an `<svg>` (ADR-0040), checked against the vocabulary in
  `@unframework.dev/ir`'s `html.ts` and `svg.ts`: element names (UF3001, UF3002, tested against Vue's
  and Angular's lists, and SVG's against parse5's case adjustments), the nesting the browser's
  parser repairs (UF3003, tested against parse5, Svelte and Vue, and seen through conditionals,
  lists and fragments), attribute names and values (UF3004 to UF3008, ARIA's value types and roles
  included), and characters HTML would not keep (UF3010). Whatever the targets would render
  differently is a diagnostic; a non-canonical form has a fix. The IR it lowers keeps
  `checkInvariants` of `@unframework.dev/ir`, which its tests check on every module.

## The subset

Components with typed props, a setup, listeners and JSX (plan §9 M1 and M2, ADR-0034 to ADR-0040,
ADR-0045 onwards), and the composition of M3's core lane (ADR-0053 to ADR-0055): components that
render each other, slots, fallthrough and `defineExpose`. A `.uf.tsx` module exports at least one component;
one it does not export is lowered too, and each output writes it as a sibling file. A component
is a function declaration; one written as a value (`export const Card = (props) => …`) is UF1102,
checked as the declaration its likely fix writes (`analyze.ts`).

- **Props** (`props.ts`, `declarations.ts`): the one parameter, destructured with static defaults or
  kept as one object read as `props.x`, typed by a type read from its shape through the type oracle
  (ADR-0067), whatever its form: an object type literal, a local `interface` or `type`, one imported
  from a relative `.ts`, a `.uf.tsx`, a `.uf.ts` or a package, an `extends` chain, an intersection,
  or `Partial`, `Required`, `Pick`, `Omit` or `Readonly`. A member the props type's own declaration
  writes, through its aliases, keeps its span and its type's text as written; one another
  declaration writes records it in `Prop.declaredBy`; one another file writes takes the props
  annotation's span and its declaring file's text. Member types keep to what every target's props
  can declare: what this module writes is checked as written, each problem once, at its own span, as
  ADR-0034 reads it, and what another file writes is checked on the shape and reported at the member
  that reaches it, or at the props annotation. A problem in one member fails the component without
  stopping the checks of the others. A prop's kinds are read from the shape (`kindsFromShape`).
  Problems are UF2001 to UF2003, a function type, or a call or construct signature this module
  writes, UF1002, and UF6001 (a type that cannot be resolved), UF6002 (a construct the default
  oracle cannot evaluate, a computed key, or a member type props cannot take), UF6003 (a member's
  type names one its file does not export), UF6004 (a props type that is not one object type) and
  UF6005 (a member two declarations type differently, or make optional in one and required in the
  other: an interface's member over its base's, two bases', or two intersection parts', read from
  the syntax this module writes through aliases and utility types; one member written once and given
  twice, as in `Partial<L> & L`, is declared once. A type another file builds is checked by
  TypeScript in that file, and the oracle reports its intersections' conflicts). Each top-level type
  declaration is reached by some component's props or setup, which the outputs copy as written, or
  exported on its own (`typeExports`); an export list may export a local type by its own name.
- **Generic components** (`analyze.ts`, `props.ts`, ADR-0068):
  `function List<T>(props: ListProps<T>)` records its type parameters, with their constraints and
  defaults as written, in `UfComponent.typeParameters`, and their names in
  `ComponentApi.typeParameters`. Its props, slots and events' payloads may name them, and a slot
  records the names its props reference. A declaration given its own type parameters, by name and
  in order, is the props type's own; any other instantiation is another declaration's
  (`declaredBy`). Type arguments on a tag (`<List<string> />`), and a generic component as a
  candidate of `<component is>`, are UF6006: its consumer's props infer `T`.
- **Types from other modules** (`shapes.ts`, ADR-0067): `import type` (or a `type` specifier) from
  any module but the authoring API and a framework is a `typeImports` entry, which every output
  re-imports by name; `export type { … } from` is a `typeExports` re-export. The analyzer is
  synchronous, so `shapeQueries(parsed)` lists the types whose shapes it reads (each props
  annotation, each type argument of `defineEmits`, `defineModel` and `defineSlots`, each
  `InjectionKey<…>`'s argument, and each annotation or type argument in a function's body that
  names an imported type), and `analyze(parsed, { shapes })` takes them, as the compiler's oracle
  resolved them. Without `shapes` it reads the module's own declarations (`localShapes`), and an
  imported type is UF6001. The shapes reach the API, setup and render contexts.
- **Shared modules and module-level values** (`shared.ts`, ADR-0070): a component reads values
  from relative `.ts` modules and its module's top-level `const`s, each through a read-only
  binding of its own (`import`, `moduleConst`), which a write (UF2011) or a change in place
  (UF2004) never touches. `analyze(parsed, { modules })` takes each shared module the source
  imports, by specifier (`sharedModuleImports(parsed)` lists them, values or types), as the
  compiler's resolver read it: a value import of one it could not read, or of one that reaches a
  file it could not read, is UF1202; one that imports a framework or `@uxfront/unframework`, itself or
  through another `.ts` (`moduleSpecifiers(parsed)` lists what a module imports), is UF1204, for
  a type import too. Both are module-level errors. The module records its value imports
  (`moduleImports`) and the constants its components read, with those they read in turn
  (`constants`). A constant is a plain value (`lowerConstants`): a function, `const f = (…) =>
  …`, whose body runs once called, or any other value, which runs as the module loads, but for
  the arrows it holds.
  - It reads the module's other constants, its value imports and the pure globals (UF3020). As
    the module loads it reads no constant declared after it, itself or through the functions it
    calls, a function constant passed to a call (a table that holds functions is only read), or an
    arrow a value holds and calls through any name or member that reaches it (`O.m()`, `P.m()` with
    `P = O`, `O.a.m()`, `O.m.call(…)`, `[…].map(O.m)`), included (UF2023). An arrow runs then only where it is called in place, passed to
    a call or called through a member; one a value holds runs once called. A type it names (`typeof B`) reads nothing, and a local type
    it names is declared with it.
  - It changes in place only a fresh value, one it builds itself: a literal, a `new`, a copy
    (`filter`, `map`, `slice`, … of anything but an object literal, whose own method may give
    what it holds), the receiver a method returns (`sort`, `reverse`), a deep copy and all it
    holds (`structuredClone`, `JSON.parse`), or a function's local that only ever holds one (a
    `reduce` accumulator too, but never another parameter, which holds what its caller gives).
    Freezing a value changes nothing anyone reads, so `Object.freeze(…)` is plain, and a
    component's setup and client code accept it of a module's value too. Anything else written,
    deleted or changed by a mutating method, through `as`, `!`, an alias or a pattern too, is
    UF2004. A function writes only its
    own locals (UF2011).
  - It holds no JSX (UF3012), and no `this`, `import.meta`, `import()`, function expression or
    class, and calls no computed member (UF1002).
  - Chance, the clock and the locale are UF3019 as the module loads, and a global only client
    code may read (`console`, `document`, …) UF3020. In a function, or an arrow a value holds,
    they mark the constant `nondeterministic` or `clientOnly`, and a value that holds such a
    function carries it (not one that only reads it, as `Object.keys(TABLE)` and
    `Object.values(TABLE).length` do). A call of one as the module loads reports it there when
    it is called by name or through a member that reaches it (`f()`, `O.m()`, `O.m.call(…)`,
    `[…].map(O.m)`). One a callback calls (`L.map((f) => f())`), or a function a table is
    passed to (`pick(TABLE)`), is a known gap. A
    template, a getter or an initial value that calls or reads one (`XS.map(format)`, `O.d()`),
    or a local function it reaches, reports it (UF3019, UF2014), as setup does; client code may
    call it.
  - A `let`, a destructured or exported `const` and a `const` of two names are UF1002. Qwik
    reads both kinds where they are declared, so a getter's function may read them (UF2014).

  A shared module's imports include its `import x = require("…")` and each `import()` of a string
  or a template without holes; `unfollowedImports(parsed)` lists what it loads that the compiler
  cannot follow (any other `import()`, `import.meta.glob`), which is UF1202.

- **Composables** (`composables.ts`, ADR-0069): a `.uf.ts` module holds no component, and each
  named export `use[A-Z]…`, a function declaration, is a composable, lowered into
  `UfModule.composables`. Its body is a setup under a component's rules (`declareSetup`), with
  parameters in place of props and a returned object in place of JSX.
  - Each parameter is a name with a type, an `argument` binding read as a destructured prop is.
    Its type gives its kind: a function type without parameters is a getter, any other function
    type a callback, which only client code reads, and anything else a value.
  - The last statement returns a shorthand object of the setup's state, derived values, local
    functions and constants.
  - The module's API lists a `ComposableApi` per composable: each parameter's kind and type, each
    member's kind and its type where the source writes one, whether a returned function is
    `async`, and `pure` or `client` by its summary, and `hasEffects` where the setup holds a
    watcher or a lifecycle hook. A composable with an error is left out of it.
  - UF2035 rejects a call of `useId`, `useTemplateRef`, `provide`, `inject` or a `define*` macro,
    a call of another composable (one the module declares, or imports from a `.uf.ts`), a default
    export, an export named otherwise, a `use*` function the module does not export or writes as
    a value, an `async` or generator function, a parameter without a type, with a default value or
    written as a pattern, a callback read outside client code, a return of any other shape, and a
    module that exports no composable. An injection key in a `.uf.ts` module is UF1002: it stays
    in the `.uf.tsx` module that provides it (ADR-0054).
  - **The call site.** A component imports a `.uf.ts` module's composables by name, and calls
    each at the top level of its setup as `const { on, toggle } = useToggle(false)`, which lowers
    to a `Use` item. Each argument is read as its parameter's kind says. A value is read once,
    as an initial value is, a getter is an arrow written in place and read as a `computed`'s
    getter, and a callback is an arrow written in place and read as client code. Each destructured member is a `used*` binding of
    the member's kind (`usedState`, `usedDerived`, `usedFn`, `usedConst`), and the item copies
    the API's `hasEffects`. A write of a returned ref is UF2036, a reactive read passed to a value
    parameter is UF2007 (a warning), and a template, a getter or an initial value that calls a
    returned function the API doesn't mark `pure`, itself or through a local function, is
    UF2014. A call that isn't destructured by a top-level `const`, explicit type arguments, a
    wrong number of arguments, a getter or a callback not written in place, and a member the
    composable doesn't return are UF1002.

- **The authoring API** (`authoring.ts`): named imports from `"@uxfront/unframework"`, recognized by the
  binding each declares (ADR-0006), as the package exports them (a test reads its `index.ts`).
  Anything else is UF2016.
- **Composition** (`api.ts`, `components.ts`, ADR-0053 to ADR-0055):
  - A component's API (`ComponentApi`: its props, events, slots, exposed functions, options and
    the shape of its root) is read from its declarations alone, before any component is lowered:
    the module's components render each other and themselves, and `analyze` returns the module's
    API for the compiler's resolver, whatever its templates hold. Its props, events and slots are
    the members of their types' shapes (ADR-0067), so a type the module imports, extends or builds
    with a utility type reaches it; a prop, a model, a scoped slot's props and a key name what
    their types reference (`references`), and a prop typed by an alias of a union of literals
    holds them (`literals`). A slot the component may render more than once at a time, under a
    list, in two places that render together or in a fill its child repeats, is `repeated`
    (`repeated.ts`, ADR-0126), and one it renders inside a named or scoped fill of a child, or in
    the default fill of a child whose default slot is `inFill`, is `inFill` (ADR-0128), both read
    once every component's API is known. The lowering copies them onto the slot's declaration.
  - `analyze(parsed, { imports })` takes the API of each `.uf.tsx` module the source imports,
    and of each `.uf.ts` module whose composables a `.uf.tsx` imports (ADR-0069), by specifier
    (`componentImports(parsed)` lists them, and a `.uf.ts` module asks for none): an import the
    resolver gave nothing for, or a name the module does not export, is UF1202, and the module
    records each one it lowers (`ModuleImport`).
  - A PascalCase tag names an imported component, one of the module's own, or the component
    itself (UF3047 otherwise, with a likely fix to a close name). Its attributes are props, the
    listeners of the events it declares (`onClear`, a local function or an arrow whose parameters
    are the payload; an option suffix is UF3043, with a safe fix), `class` and `style`, which fall
    through to its root (UF3045 where it renders neither: `inheritAttrs: false`, or a root that is
    not one element, one component or one `<component is>` over tags whose tags the API reads,
    ADR-0119), `key` in a list, and a `ref` that holds what it exposes
    (UF3046 where it exposes nothing). Its children fill its default slot, or one slot object
    fills its slots with arrow functions that return JSX (UF3040), a scoped fill's parameter
    binding `slotScope` names; `slots.title` in a slot object, or `{slots.default?.()}` as the
    children, forwards the parent's own slot. What the child does not declare is UF3035, UF3036
    or UF3038 (layer 2 of §5.6). Its root element is checked where it sits, as the element would
    be (UF3003).
  - `defineSlots` (UF2029: an optional method each, named apart from the props, the models and
    the events' callbacks), `defineExpose` (UF2030: the setup's local functions, in shorthand) and
    `defineOptions` (UF2031: `{ inheritAttrs: false }` alone). A component renders a slot with
    `{slots.title?.()}`, its props an object literal and its fallback after `??`, and tests one
    with `slots.title` in a template (`SlotReference`); any other use is UF3041.
- **Layer 2 of §5.6** (`cross-component.ts`, ADR-0055): what a parent's compile checks against a
  child's API, before any output exists.
  - A prop, event, model or slot-object key the child does not declare is UF3035 to UF3038, with
    the name it may mean (`closest`: case-insensitive, within a third of the declared name's
    length in edits, and at least one) and a likely fix that renames it. No rename is offered
    where the element already writes that name or one close to it, which the rename would set
    twice; on a slot object's shorthand or method member, whose key is more than a name; or on
    `<component is>`, whose candidates may each mean another name.
  - A string, number or boolean literal passed to a prop typed by a union of literals (`tone?:
    "info" | "warning"`) that is none of them is UF3039, with the closest string literal or the one
    it begins alone (`"warn"` for `"warning"`), and a likely fix that writes it. The fix is
    withheld on `<component is>`, and in a JSX string for a literal holding `"`, `\`, `&` or a
    line break, which the string cannot hold as written. The union is read from the type as the
    child writes it, or for an alias from the literals the child's API resolved
    (`ApiMember.literals`, ADR-0067). A union with a wider member is not checked, and the
    outputs' type checks (L4) catch the rest.
- **Models** (`setup.ts`, `models.ts`, ADR-0054): `const value = defineModel<T>("value", { default,
  required })` declares a `model` binding, read and written as `value.value`, as state is; the
  name is a camelCase string literal apart from the props, the other models and an event's
  change callback (`valueChange`), and the options static (UF2028, with a safe fix that names a
  nameless model `"value"`). `v-model={text.value}` on a form control binds the value or checked
  state of the control its tag and static `type` make (`ModelAttribute.control`: text-like
  inputs, number and range, `<textarea>`, `<select>`, `<select multiple>`, a checkbox of a boolean
  or, with its `value`, of an array, a radio with its `value`), with one modifier in Vue JSX's
  spelling (`v-model_trim`, `_lazy`, `_number`); `v-model:value={…}` on a component binds a model
  it declares (UF3037 otherwise, with the model it may mean). Each binds a `state`'s or a model's
  `.value` of the kind the control writes; anything else is UF3042, with a safe fix to
  `v-model:<name>` on a component with one model.
- **Context** (`analyze.ts`, `setup.ts`, ADR-0054): a module's keys are its exported
  `const ThemeKey: InjectionKey<T> = Symbol("…")` (UF2033 otherwise, a module-level error), in
  its API for the resolver, and a module imports another's keys by name. `provide(Key, value)`
  and `const theme = inject(Key, fallback)` name a key (UF2032), `inject` before `provide` of
  the same key; `inject` declares a read-only `context` binding (UF2034 at a write through it). A
  key of a ref (`InjectionKey<Ref<number>>`) is provided the ref whole, a `state`, `derived` or
  `model` binding by its name, injected with a fallback ref, and read as `count.value`.
- **Dynamic components** (`dynamic.ts`, ADR-0054): `<component is={…}>` over a literal, a
  conditional of literals or of components, or a value typed as a union of tags; the leaves are
  all tags (whose children each tag must take, and whose attributes at least one must, each
  rendering only on the tags that take it, `DynamicNode.only`, ADR-0119) or all components
  (whose attributes and fills each must declare), each a `component` binding. Anything else is
  UF3044.
- **Stylesheets** (`styles.ts`, ADR-0063): a relative `.css` side-effect import, `import
  "./Card.css"`, is the sheet of the module's one component. `analyze(parsed, { stylesheets })`
  takes each sheet the resolver read, by specifier (`stylesheetImports(parsed)` lists them), with
  its file and whether the codegen scoper found `:slotted()` in it. The component gets the sheets
  in source order (`styles`) and their scope id (`scopeIdOf`: FNV-1a over its name and the sheets'
  text, never a path), and its API gets `styles: { scopeId, slotted }`. A module of several
  components is UF5001, a sheet that does not parse UF5002 at the error in the sheet's file, a
  preprocessor's language UF5003, and a sheet the resolver could not read UF5005. Another import
  of a stylesheet (for a binding, or not relative) is UF1002. Selectors are checked by the scoper
  in `compile()` (UF5004).
- **Imports that pass through** (`pass-through.ts`, ADR-0064): an import whose specifier starts
  with one of `analyze(parsed, { passThrough })`'s prefixes (`["virtual:"]` by default), the
  modules a bundler plugin registers such as a styling engine's, becomes one of the module's
  `passThroughImports`, which every output keeps as written: named imports, each read only as a
  call in a `class` part (an `Import` reference), or a side-effect import, whatever its suffix.
  What the analyzer classifies itself (the authoring API, a framework, a `.uf.tsx` or relative
  module) never passes through. A default, namespace or type-only import, a name read anywhere
  else, and a name nothing reads are UF5006; a local name a setup binding couldn't take, or a
  prop's, is UF2003.
- **The setup** (`setup.ts`): each statement before the return, in source order, as a setup item
  and a binding (ADR-0045): `ref`, `computed`, `useTemplateRef`, `useId`, `const`, `let`, local
  functions, `watch` (a ref, a getter or an array of them; `immediate` and `flush`),
  `watchEffect`, `onMounted`, `onUnmounted`, and the events of `defineEmits` (UF2009). A first
  pass declares every binding, so client code reads what is declared after it; a second walks
  each item's code in source order. A macro elsewhere is UF2005, one whose result is not bound
  UF2006, an early return UF2012, a reserved name UF2003, and a statement the setup would only run
  UF1002. The types the setup's code writes are roots of `collectTypes`, copied as written. An
  event's name is camelCase apart from the props' names, and no Angular expression keyword,
  allowed global or `constructor` (UF2008, renamed by a safe fix), its payload a props
  type (UF2009); a watcher watches a ref, a getter or an array of them
  (UF2020, with fixes for a prop and a ref's value); state and a setup `let` have a type the
  outputs can declare, and an annotated `let` without a value one that admits `undefined`
  (UF2021); a callback passed by name is UF2022 (wrapped by a safe fix); a
  watcher's default options are UF1002 (removed by a safe fix), `immediate` with `flush: "post"`
  UF2013; `onCleanup` is only called, at once (UF2013 for an immediate watcher, else UF1002).
- **Expressions and code** (`expressions.ts`, `code.ts`): one walk in three modes (ADR-0045),
  which resolves every name with `@typescript-eslint/scope-manager` (`scope.ts`, which tells the
  setup's names, function-local names and the module's apart) and records it as a reference. A
  template expression keeps to the subset every target reads alike, Angular's template language
  included: names are props, the setup's bindings (a ref's value as one reference spanning
  `x.value`, UF3026 for the ref alone), list variables, expression-local arrow parameters and the
  allowed globals; anything else is UF3020, UF3019 (time, chance, locale) or UF1002. Impure
  expressions are UF3021, `??` and `?.` on a value that is never nullish UF3023, a parameter that
  shadows a rewritten name, takes an Angular keyword or is never read UF3024 (a part the walk
  reports without reading counts as reading every parameter it names). A getter and an initial
  value are pure code, script or class code on every target; client code (handlers, callbacks,
  hooks, local functions) reads every global lib.dom declares (a `window` member whose bare name
  reads like the component's own is UF3020, read through `window` by a likely fix), and has
  statements (those the React Compiler cannot compile included: React's output opts out of it,
  ADR-0046), writes of state as statements of their own (`Write`; a type assertion on the
  written target is UF1002, with a likely fix that removes it;
  UF2011: an arrow passed to a call writes in a block body, but for an `onCleanup` callback,
  with a fix), emits of declared events (`Emit`, UF2017), `if (isDev)` (`Dev`, ADR-0117: a
  top-level one is a `DevCheck` item, pure code that may read `console`; any other read of
  `isDev` is UF2040), `await nextTick()` (`Api`; a callback
  is UF2025, judged with the rules, and so are `nextTick` used as a value and a call of it through
  parentheses, an assertion or type arguments, written bare by a safe fix), the event parameter's
  members (`Event`) and the leading `preventDefault()` and `stopPropagation()` calls, which Vue's
  modifiers and Qwik's markers read (after guard clauses that test only the event, which codegen's
  `handlerControls` reads, and no other statement that may leave the body); any other control runs
  in place, but one after an `await` or in a function inside the handler, which runs once the
  event is over (UF3033). The walk also judges what needs the syntax (ADR-0045): a change in place
  of a value code did not build itself, or of what a shallow copy holds, a destructuring's and a
  loop's member targets included (UF2004, with fixes that replace a ref's value whole;
  `origins.ts` tracks where each value comes from, a name's through every value the component's
  code writes to it, and what a value code built holds through what the code writes into it), a
  setup `let` or a template ref read where values are tracked (UF2010; in `watchEffect`, with the
  rules), a local function used as a value (UF2022), a rendered element (a template ref's, the
  event's, a node reached from one, or an item of one's collection) whose structure or text code
  changes by hand, or whose classes or style it changes where the template binds them (UF3028), a
  ref's value, a prop outside the template, or a member of either, used where only a condition's
  narrowing (or an assignment's before it) makes it one kind of a union, read into a local,
  returned or assigned whole after it (UF3031, with a fix that reads it into a local before the
  first statement that narrows it), an event member React's synthetic event lacks or the event
  used whole (UF3032), a local that shadows a rewritten name (UF3024), the clock, chance and the
  locale in a getter or an initial value (UF3019) and a global only client code reads there
  (UF3020). A small syntactic model of value kinds (`types/`) feeds the checks that depend on
  what a value can be, narrowed where a reference is read by the tests around it (truthiness,
  `typeof`, `Array.isArray`, a literal, a discriminant) as TypeScript narrows its type, where
  every target keeps the narrowing (`narrowing.ts`, which also reads the tests of the `if`
  statements around code and before it, and the nearest write before a read in its function). A
  read that relies on a condition or a write showing it, or a member path off it, present is
  marked in the IR (`BindingReference.narrowed`, ADR-0046), with where that condition is (the
  read's own function or expression, a closure around it for a destructured prop, or the template
  around a handler, which also marks a handler's read it narrows by kind), for the targets that
  read it through a call or a mirror, and so is a compound write's target its operator reads
  (`if (count.value !== null) count.value += 1`, `WriteReference.narrowed`); the setup's kinds
  follow TypeScript's inference (a `ref` widens a fresh literal, a `computed` keeps a union).
- **The rules over summaries** (`rules.ts`): judged once the setup and the render tree are
  lowered, with every local function's summary (`summarize` of `@unframework.dev/ir`, which the
  invariants and the targets read too) and what the walks noted (`CodeFacts`): the calls a
  template, a getter or an initial value makes of an impure function (UF2014) or one that reads
  the clock, chance or the locale (UF3019); a `watchEffect` reading a setup `let` or a template
  ref while it runs, itself or through a function (UF2010); an immediate watcher's callback that
  is not safe on the server (UF2013); a watcher that reads the DOM before it updates (UF2018, with
  the likely fix that adds `{ flush: "post" }`; the globals that see what a render changes are
  `readsDom`'s, and what follows an `await nextTick()` every path to it passes reads the updated
  DOM); a read before declaration in code the setup runs (UF2023; a call of a
  `function` declaration, which is hoisted, is judged by what it reads and reaches); a call of a
  function that touches state inside a callback that runs at once, and recursion (UF2024); a
  `watchEffect`'s, or an object-valued getter's, reactive read under a condition (UF2015); a
  setup `const` that reads a prop, a ref or a `computed` (UF2007, a warning, with the likely fix
  that makes it a `computed`); and an authoring type in a copied annotation (UF2019, with a fix
  that removes an inferred one). `client-rules.ts` judges client code the targets run in
  different orders: `nextTick` given a callback (UF2025, with a safe fix that awaits it where
  the function can become `async`), a template ref read by what teardown runs (a call, or a
  function passed to a call that runs it; `removeEventListener` runs nothing) or an `async`
  `onUnmounted` (UF2026), a `watchEffect` that writes a state it reads while it runs (UF2027;
  `suspension.ts` finds what runs after an `await` or in a function handed to a timer, `then`,
  `addEventListener` or `onCleanup`, written in place or held in a local `const`, and marks the
  references there `later` in the IR, which UF2015, UF2010 and every target's dependency list
  leave out, ADR-0048), and `preventDefault()` in what a passive listener runs
  (UF3034, with a safe fix that removes it). `type-queries.ts` reports
  a type query of a prop, a setup binding, a list variable or the authoring API, which the outputs
  respell or erase (UF1002); a function's or a handler's parameter is an ASCII identifier
  (UF2003).
- **Children** (`lower.ts`, `lists.ts`): text, expressions rendered as text (UF3016), conditionals
  (`c && X`, `?:` chains holding JSX; UF3025 for `||` and `??` with JSX, fixed as `x ? x : …` and
  `x != null ? x : …` where `x` is a reference that renders as text) and keyed lists
  (`source.map((item, index) => <el key={…}>`; UF3013 to UF3015, UF3018 for the source and the
  key; `source?.map(…)` is a list whose `?.` is UF3023, or UF3018 with the fix
  `(source ?? []).map(…)`). Texts side by side are one text, whatever drops or flattens between
  them. A line feed that can start a `<pre>`, through conditionals and past what can render
  nothing, is UF3017; text in an `<iframe>`, which the parser reads as raw text, is UF3003.
- **Listeners and template refs** (`listeners.ts`): Vue's names lowered to the DOM's event and
  one option (UF3004 for another spelling, with the rename; UF3006 for an event no element
  receives alike), handlers that name a local function or are written in place (UF3029; one in a
  list, or one that reads a value a condition around it narrows, is one call Angular's template
  statements read, and writing that value is no read), and `ref={input}` on one element outside
  lists (UF3027). An element's
  listeners are judged by Svelte 5.57.1's five handler-dependent accessibility rules (`a11y.ts`,
  UF3030), on the source's listeners, its tables Svelte's own.
- **Teleport** (`teleport.ts`, ADR-0098): `<Teleport to>`, the authoring API written only as a
  tag, recognized by its import's binding, lowered to a `Teleport` node around its one element,
  which is checked where the teleport is (UF3003 for an element its place does not permit), and
  `to` decoded as JSX decodes an attribute. `to` is a static selector (UF3053), and the content
  exactly one element (UF3054). Another attribute is UF3035, `key` UF3014, `ref` UF3046, a spread,
  a list's element, a teleport inside an `<svg>` and `Teleport` used as anything but a tag
  UF1002. A component whose whole render is a teleport is a root of kind `other`, wrapped in a
  fragment.
- **Transition** (`transition.ts`, ADR-0100): `<Transition name appear>`, the authoring API written
  only as a tag, recognized by its import's binding, lowered to a `Transition` node around its one
  element or one conditional of elements. `name` is a string literal with no whitespace, `"v"` by
  default, and `appear` a literal (UF3058). The child is one element, or one conditional whose
  every branch is one element or nothing (UF3057). Another attribute is UF3035, `key` UF3014, `ref`
  UF3046, a directive UF3056, and a spread, a transition anywhere in a list's body and `Transition`
  used as anything but a tag UF1002. A component whose whole render is a transition is a root of
  kind `other`, wrapped in a fragment.
- **Async setup** (`setup.ts`, ADR-0101): an `async` component, whose top-level
  `const user = await …` lowers to an `Await` item with an `awaited` binding. Any other `await` at
  the top level of the setup is UF2038. An `await` after another setup item, and an awaited
  expression that reads a setup binding but an earlier awaited one, is UF2039. `api.ts` sets
  `ComponentApi.async` when the setup awaits, and an async candidate of `<component is>` is UF1002.
- **Directives** (`directives.ts`, ADR-0099): a top-level `const vName = defineDirective<T>({ … })`
  of a `.uf.tsx` module, or a `.uf.ts` module's named export, lowered with its method hooks, whose
  code reads its parameters, client globals and the module's constants and value imports, and
  `v-name={value}` on an element lowered to a `Directive` attribute. The constants an in-file
  directive reads become the bindings of each component that applies it. A definition outside
  that form is UF2037, a name no directive has UF3055, a directive on a component, `<Teleport>`,
  `<Transition>` or `<component is>`, without a value or with a value built in place UF3056, and an argument, a
  modifier and a spread's key UF1002. A directive in a list's body, or in a scoped fill with a
  value that reads the fill's props, lowers as any other (ADR-0108). A setup name that shadows a
  directive is
  UF3024. `directiveValueQueries` names each directive's value for the type oracle, from the
  syntax, and a value the oracle's answer (`AnalyzeOptions.directiveValues`) says is not of the
  directive's `T` is UF6007, at the value (ADR-0109). Without an answer, no value is checked.
- **Raw HTML** (`raw-html.ts`, ADR-0097): `innerHTML={markup}` lowered to a `RawHtml` attribute,
  with its warning (UF3051), on an HTML element that holds content and has no children (UF3052),
  from a string only (UF3018). A static string reads alike in JSX and in JavaScript, as a static
  prop's does.
- **Attributes** (`attribute-names.ts`, `attributes.ts`, `enumerated.ts`, `class.ts`, `style.ts`,
  `aria.ts`): name checks first, whatever the value; then static values, literals in braces (written
  statically, UF3004), bindings whose kinds must fit the attribute and whose values every typed
  target's element types accept (UF3018: an enumerated attribute's tokens, a string where a target
  types one), `class` parts, `style` declarations (parsed by `@unframework.dev/parser`, UF3022 for what
  the targets cannot keep apart) and spreads of objects whose keys a type declares: a prop's, a
  list's item's, or a setup value's whose type is written as an annotation or as `ref`'s type
  argument, read from its shape. A spread that reads any setup value whose type is not written so,
  its source or a condition's, is UF1002, and one that reads a setup value whose type does not
  resolve in full UF3048. A spread records whether its object may be nullish where it renders
  (`spread-source.ts`): its kinds say whether its type may be, and the conditions around it narrow
  it as every target's checker does; a test the compiler does not follow is UF1002, and a source the
  conditions show is absent UF3004. A bound `value` that may be nullish on the elements whose
  `value` some targets set as a property (`NULLISH_VALUE_ELEMENTS`) is UF1002.

Every fix leaves exactly the diagnostics that had none once all are applied (the harness's L1),
which the tests check for each fix, for each pair that can meet, and over random mixes.

## Tests

`pnpm --filter @unframework.dev/analyzer test`. Besides the rules' own tests, the conformance tests run
the tools the rules stand for: parse5 (the HTML parser's repairs and SVG adjustments), Svelte, Vue
and Angular (element and attribute tables, ARIA warnings, Angular's security schema), Babel, oxc
and esbuild (JSX text), and Angular's template parser over a seeded fuzz of every accepted
expression form. `types-conformance.test.ts` runs `tsc` (the executable, never the API) over
probes of every attribute of every element against Vue's, React's, Solid's, Qwik's, Svelte's and
Astro's element types, resolved from the target packages, under the names each target prints:
what the analyzer accepts in a binding, every target's types accept, and every name it accepts,
the authoring types, React's and Vue's declare. `kinds-conformance.test.ts` pins the setup's
kinds against TypeScript's inference, `events-conformance.test.ts` the IR's event vocabulary
against the authoring types, lib.dom and React's synthetic events, and `a11y-conformance.test.ts`
UF3030's tables against Svelte's and its verdict on every HTML element, with each handler, role
and `tabindex` its rules read, against Svelte's compiler. The IR holds the tables both read
(`UNDECLARED_ATTRIBUTES`, `UNBINDABLE_ATTRIBUTES`, `RESERVED_TYPE_NAMES`, `CSS_PROPERTIES`), so
`checkInvariants` rejects the same.

A local run is fast, and CI runs every check at full strength. With `CI` set, the property tests
run at their full sizes with their own seeds, and `types-conformance.test.ts` runs `tsc` every
time. Locally, each property test takes a seeded sample of 500 (`test/property.ts`), and the
probe's verdicts are kept in `node_modules/.cache/types-conformance/` under a hash of everything
that decides them (`test/probe-cache.ts`). These variables change that:

| Variable               | Effect                                                                   |
| ---------------------- | ------------------------------------------------------------------------ |
| `UF_PROPERTY_RUNS=<n>` | Runs `n` samples of each property test, at most its full size, in CI too |
| `UF_PROPERTY_SEED=<n>` | Draws the samples with seed `n`                                          |
| `UF_TYPES_CACHE=0`     | Runs `tsc` and ignores the cache, as CI does                             |

A failing property test names its seed and its size. To replay it, set both variables to those
values and run that test alone with `-t`.
