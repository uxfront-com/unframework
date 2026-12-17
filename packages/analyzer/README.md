# @unframework.dev/analyzer

Passes P2 (analyze) and P3 (lower) of the Unframework compiler (plan §5.1):

- `analyze(parsed)` checks a parsed `.uf.tsx` module and lowers each component's returned JSX into
  the portable IR, or a `.uf.ts` module and its composables (ADR-0069). It reports every construct
  it can't lower as a diagnostic, and never copies code through unanalyzed (P2). It never throws.
  A syntax error stops it.

  Any other module-level error (an import, a top-level declaration) drops every component. The
  components are still checked, so fixing that error reveals nothing new. An error in a component
  drops that component only.

- JSX text means what every JSX implementation agrees it means. Babel (Vue's and Solid's JSX)
  decodes character references and then trims lines. TypeScript, oxc (the React target's JSX) and
  esbuild trim the raw lines first, Unicode whitespace too, and split them at U+2028 and U+2029.

  `readJsxText` and `readJsxAttribute` read text and attribute strings by Babel's rules, and find
  every place the others disagree. The analyzer reports each one (UF3009) instead of choosing a
  reading. Its fix keeps Babel's reading wherever applying every fix of the text reveals nothing
  new. `decodeJsx` decodes references.

  The tests check this against the real Babel, oxc and esbuild. JSX decodes only XHTML's named
  references. A name only HTML decodes (`&check;`) renders as written on every target, and that's a
  warning (UF3011).

- Markup is HTML, or SVG inside an `<svg>` (ADR-0040), checked against the vocabulary in
  `@unframework.dev/ir`'s `html.ts` and `svg.ts`. The checks cover element names (UF3001, UF3002),
  tested against Vue's and Angular's lists, and SVG's against parse5's case adjustments. They cover
  the nesting the browser's parser repairs (UF3003), tested against parse5, Svelte and Vue, and seen
  through conditionals, lists and fragments.

  They also cover attribute names and values (UF3004 to UF3008), ARIA's value types and roles
  included, and characters HTML wouldn't keep (UF3010). Whatever the targets would render
  differently is a diagnostic. A non-canonical form has a fix. The IR it lowers keeps
  `checkInvariants` of `@unframework.dev/ir`, and its tests check that on every module.

## The subset

The subset covers components with typed props, a setup, listeners and JSX (plan §9 M1 and M2,
ADR-0034 to ADR-0040, ADR-0045 onwards). It also covers the composition of M3's core lane (ADR-0053
to ADR-0055): components that render each other, slots, fallthrough and `defineExpose`.

A `.uf.tsx` module exports at least one component. One it doesn't export is lowered too, and each
output writes it as a sibling file.

A component is a function declaration. One written as a value (`export const Card = (props) => …`)
is UF1102. It's checked as the declaration its likely fix writes (`analyze.ts`).

- **Props** (`props.ts`, `declarations.ts`): the one parameter, destructured with static defaults or
  kept as one object read as `props.x`. Its type is read from its shape through the type oracle
  (ADR-0067), whatever its form: an object type literal, a local `interface` or `type`, one imported
  from a relative `.ts`, a `.uf.tsx`, a `.uf.ts` or a package, an `extends` chain, an intersection,
  or `Partial`, `Required`, `Pick`, `Omit` or `Readonly`.

  A member the props type's own declaration writes, through its aliases, keeps its span and its
  type's text as written. A member another declaration writes records it in `Prop.declaredBy`. One
  another file writes takes the props annotation's span and its declaring file's text.

  Member types keep to what every target's props can declare. What this module writes is checked
  as written, each problem once, at its own span, as ADR-0034 reads it. What another file writes is
  checked on the shape, and reported at the member that reaches it or at the props annotation.

  A problem in one member fails the component, and the checks of the others still run. A prop's
  kinds are read from the shape (`kindsFromShape`).

  Problems are UF2001 to UF2003. A function type, or a call or construct signature this module
  writes, is UF1002. UF6001 is a type that can't be resolved, and UF6002 a construct the default
  oracle can't evaluate, a computed key, or a member type props can't take. UF6003 is a member's
  type that names one its file doesn't export, and UF6004 a props type that isn't one object type.

  UF6005 is a member two declarations type differently, or make optional in one and required in
  the other: an interface's member over its base's, two bases', or two intersection parts'. The
  analyzer reads them from the syntax this module writes, through aliases and utility types. One
  member written once and given twice, as in `Partial<L> & L`, is declared once. A type another
  file builds is checked by TypeScript in that file, and the oracle reports its intersections'
  conflicts.

  Each top-level type declaration is reached by some component's props or setup, or exported on its
  own (`typeExports`). The outputs copy a reached one as written. An export list may export a local
  type by its own name.

- **Generic components** (`analyze.ts`, `props.ts`, ADR-0068):
  `function List<T>(props: ListProps<T>)` records its type parameters in
  `UfComponent.typeParameters`, with their constraints and defaults as written. It records their
  names in `ComponentApi.typeParameters`. Its props, slots and events' payloads may name them, and a
  slot records the names its props reference.

  A declaration given its own type parameters, by name and in order, is the props type's own. Any
  other instantiation is another declaration's (`declaredBy`). Type arguments on a tag
  (`<List<string> />`), and a generic component as a candidate of `<component is>`, are UF6006: its
  consumer's props infer `T`.

- **Types from other modules** (`shapes.ts`, ADR-0067): `import type` (or a `type` specifier) from
  any module but the authoring API and a framework is a `typeImports` entry. Every output re-imports
  it by name. `export type { … } from` is a `typeExports` re-export.

  The analyzer is synchronous, so `shapeQueries(parsed)` lists the types whose shapes it reads.
  Those are each props annotation, each type argument of `defineEmits`, `defineModel` and
  `defineSlots`, each `InjectionKey<…>`'s argument, and each annotation or type argument in a
  function's body that names an imported type. `analyze(parsed, { shapes })` takes them, as the
  compiler's oracle resolved them.

  Without `shapes` it reads the module's own declarations (`localShapes`), and an imported type is
  UF6001. The shapes reach the API, setup and render contexts.

- **Shared modules and module-level values** (`shared.ts`, ADR-0070): a component reads values
  from relative `.ts` modules and its module's top-level `const`s. Each comes through a read-only
  binding of its own (`import`, `moduleConst`), and a write (UF2011) or a change in place (UF2004)
  never touches it.

  `analyze(parsed, { modules })` takes each shared module the source imports, by specifier, as the
  compiler's resolver read it. `sharedModuleImports(parsed)` lists them, values or types. A value
  import of one it couldn't read, or of one that reaches a file it couldn't read, is UF1202.

  One that imports a framework or `@uxfront/unframework`, directly or through another `.ts`, is
  UF1204, for a type import too. `moduleSpecifiers(parsed)` lists what a module imports. Both are
  module-level errors.

  The module records its value imports (`moduleImports`) and the constants its components read,
  with those they read in turn (`constants`). A constant is a plain value (`lowerConstants`). It's a
  function, `const f = (…) => …`, whose body runs once called, or any other value. Any other value
  runs as the module loads, except for the arrows it holds.
  - It reads the module's other constants, its value imports and the pure globals (UF3020). As the
    module loads, it reads no constant declared after it, directly or through the functions it
    calls (UF2023). That includes a function constant passed to a call. A table that holds
    functions is only read.

    The same goes for an arrow a value holds and calls through any name or member that reaches it
    (`O.m()`, `P.m()` with `P = O`, `O.a.m()`, `O.m.call(…)`, `[…].map(O.m)`). An arrow runs then
    only where it's called in place, passed to a call or called through a member. One a value holds
    runs once called. A type it names (`typeof B`) reads nothing, and a local type it names is
    declared with it.

  - It changes in place only a fresh value, one it builds. That's a literal, a `new`, a copy
    (`filter`, `map`, `slice`, … of anything but an object literal), the receiver a method returns
    (`sort`, `reverse`), a deep copy and all it holds (`structuredClone`, `JSON.parse`), or a
    function's local that only ever holds one. An object literal's own method may give what it
    holds. A `reduce` accumulator counts too, and never another parameter, since it holds what its
    caller gives.

    Freezing a value changes nothing anyone reads, so `Object.freeze(…)` is plain. A component's
    setup and client code accept it of a module's value too. Anything else written, deleted or
    changed by a mutating method is UF2004, through `as`, `!`, an alias or a pattern too. A function
    writes only its own locals (UF2011).

  - It holds no JSX (UF3012), and no `this`, `import.meta`, `import()`, function expression or
    class, and calls no computed member (UF1002).
  - As the module loads, chance, the clock and the locale are UF3019, and a global only client code
    may read (`console`, `document`, …) is UF3020. In a function, or an arrow a value holds, they mark
    the constant `nondeterministic` or `clientOnly`. A value that holds such a function carries the
    mark. A value that only reads it doesn't, like `Object.keys(TABLE)` and
    `Object.values(TABLE).length`.

    A call of one as the module loads reports it there when it's called by name or through a member
    that reaches it (`f()`, `O.m()`, `O.m.call(…)`, `[…].map(O.m)`). One a callback calls
    (`L.map((f) => f())`), or a function a table is passed to (`pick(TABLE)`), is a known gap.

    A template, a getter or an initial value that calls or reads one (`XS.map(format)`, `O.d()`),
    or a local function it reaches, reports it (UF3019, UF2014), as setup does. Client code may call
    it.

  - A `let`, a destructured or exported `const` and a `const` of two names are UF1002. Qwik
    reads both kinds where they are declared, so a getter's function may read them (UF2014).

  A shared module's imports include its `import x = require("…")` and each `import()` of a string
  or a template without holes. `unfollowedImports(parsed)` lists what it loads that the compiler
  can't follow (any other `import()`, `import.meta.glob`). That's UF1202.

- **Composables** (`composables.ts`, ADR-0069): a `.uf.ts` module holds no component. Each named
  export `use[A-Z]…`, a function declaration, is a composable, lowered into
  `UfModule.composables`. Its body is a setup under a component's rules (`declareSetup`), with
  parameters in place of props and a returned object in place of JSX.
  - Each parameter is a name with a type, an `argument` binding read as a destructured prop is. Its
    type gives its kind: a function type without parameters is a getter, any other function type a
    callback, and anything else a value. Only client code reads a callback.
  - The last statement returns a shorthand object of the setup's state, derived values, local
    functions and constants.
  - The module's API lists a `ComposableApi` per composable. It holds each parameter's kind and
    type, each member's kind and its type where the source writes one, whether a returned function
    is `async`, and `pure` or `client` by its summary. It holds `hasEffects` where the setup holds a
    watcher or a lifecycle hook. A composable with an error is left out of it.
  - UF2035 rejects a call of `useId`, `useTemplateRef`, `provide`, `inject` or a `define*` macro,
    and a call of another composable (one the module declares, or imports from a `.uf.ts`). It
    rejects a default export, an export named otherwise, and a `use*` function the module doesn't
    export or writes as a value.

    It rejects an `async` or generator function, and a parameter without a type, with a default
    value or written as a pattern. It also rejects a callback read outside client code, a return of
    any other shape, and a module that exports no composable. An injection key in a `.uf.ts` module
    is UF1002: it stays in the `.uf.tsx` module that provides it (ADR-0054).

  - **The call site.** A component imports a `.uf.ts` module's composables by name. It calls each
    at the top level of its setup as `const { on, toggle } = useToggle(false)`, and that lowers to
    a `Use` item. Each argument is read as its parameter's kind says.

    A value is read once, as an initial value is. A getter is an arrow written in place and read as
    a `computed`'s getter. A callback is an arrow written in place and read as client code.

    Each destructured member is a `used*` binding of the member's kind (`usedState`, `usedDerived`,
    `usedFn`, `usedConst`), and the item copies the API's `hasEffects`. A write of a returned ref
    is UF2036. A reactive read passed to a value parameter is UF2007 (a warning).

    A template, a getter or an initial value that calls a returned function the API doesn't mark
    `pure`, directly or through a local function, is UF2014. A call that isn't destructured by a
    top-level `const`, explicit type arguments, a wrong number of arguments, a getter or a callback
    not written in place, and a member the composable doesn't return are UF1002.

- **The authoring API** (`authoring.ts`): named imports from `"@uxfront/unframework"`, recognized by the
  binding each declares (ADR-0006), as the package exports them (a test reads its `index.ts`).
  Anything else is UF2016.
- **Composition** (`api.ts`, `components.ts`, ADR-0053 to ADR-0055):
  - A component's API (`ComponentApi`: its props, events, slots, exposed functions, options and
    the shape of its root) is read from its declarations alone, before any component is lowered:
    the module's components render each other and themselves. `analyze` also returns the module's
    API for the compiler's resolver, whatever its templates hold.

    Its props, events and slots are the members of their types' shapes (ADR-0067), so a type the
    module imports, extends or builds with a utility type reaches it. A prop, a model, a scoped
    slot's props and a key name what their types reference (`references`). A prop typed by an
    alias of a union of literals holds them (`literals`). An optional prop holds its default from
    the destructured props, as written (`default`), and the group its doc comment's `@group` names
    (`group`), which the preview reads (ADR-0140). A prop a component sets on its root component
    itself passes on without its default.

    A slot the component may render more than once at a time is `repeated` (`repeated.ts`,
    ADR-0126): under a list, in two places that render together or in a fill its child repeats. One
    it renders inside a named or scoped fill of a child, or in the default fill of a child whose
    default slot is `inFill`, is `inFill` (ADR-0128). Both are read once every component's API is
    known. The lowering copies them onto the slot's declaration.

    A component that spreads its props' rest on a child component (ADR-0136) takes that child's
    `fallthroughTag` and `refTag`, read once every API is known, as a root component's are. Its
    `restRef` says a ref on it holds that child's element, and so does a root component's above
    it. A name the child declares that it doesn't is in its `rootDeclarations`, `reason: "rest"`.

  - `analyze(parsed, { imports })` takes the API of each `.uf.tsx` module the source imports, and
    of each `.uf.ts` module whose composables a `.uf.tsx` imports (ADR-0069), by specifier.
    `componentImports(parsed)` lists them, and a `.uf.ts` module asks for none. An import the
    resolver gave nothing for, or a name the module doesn't export, is UF1202. The module records
    each one it lowers (`ModuleImport`).
  - A PascalCase tag names an imported component, one of the module's own, or the component
    itself. Anything else is UF3047, with a likely fix to a close name. Its attributes are props,
    the listeners of the events it declares, `class` and `style`, which fall through to its root,
    `key` in a list, and a `ref` that holds what it exposes (UF3046 where it exposes nothing).

    A listener like `onClear` takes a local function or an arrow whose parameters are the payload.
    An option suffix is UF3043, with a safe fix. The two that fall through are UF3045 where it
    renders neither: `inheritAttrs: false`, or a root that isn't one element, one component or one
    `<component is>` over tags whose tags the API reads (ADR-0119).

    Its children fill its default slot, or one slot object fills its slots with arrow functions
    that return JSX (UF3040). A scoped fill's parameter is a binding `slotScope` names.
    `slots.title` in a slot object, or `{slots.default?.()}` as the children, forwards the parent's
    own slot.

    What the child doesn't declare is UF3035, UF3036 or UF3038 (layer 2 of §5.6). Its root element
    is checked where it sits, as the element would be (UF3003).

  - `defineSlots` (UF2029: an optional method each, named apart from the props, the models and
    the events' callbacks), `defineExpose` (UF2030: the setup's local functions, in shorthand) and
    `defineOptions` (UF2031: `{ inheritAttrs: false }` alone). A component renders a slot with
    `{slots.title?.()}`, its props an object literal and its fallback after `??`. It tests one with
    `slots.title` in a template (`SlotReference`). Any other use is UF3041.
- **Layer 2 of §5.6** (`cross-component.ts`, ADR-0055): what a parent's compile checks against a
  child's API, before any output exists.
  - A prop, event, model or slot-object key the child doesn't declare is UF3035 to UF3038. It comes
    with the name it may mean and a likely fix that renames it. The name comes from `closest`:
    case-insensitive, within a third of the declared name's length in edits, and at least one.

    No rename is offered where the element already writes that name or one close to it, since the
    rename would set it twice. None is offered on a slot object's shorthand or method member, whose
    key is more than a name. None is offered on `<component is>` either, whose candidates may each
    mean another name.

  - A string, number or boolean literal passed to a prop typed by a union of literals (`tone?:
    "info" | "warning"`) that is none of them is UF3039. It comes with the closest string literal,
    or the one it begins alone (`"warn"` for `"warning"`), and a likely fix that writes it. The fix
    is withheld on `<component is>`. It's also withheld in a JSX string for a literal holding `"`,
    `\`, `&` or a line break, since the string can't hold that as written.

    The union is read from the type as the child writes it, or for an alias from the literals the
    child's API resolved (`ApiMember.literals`, ADR-0067). A union with a wider member isn't
    checked, and the outputs' type checks (L4) catch the rest.

- **Models** (`setup.ts`, `models.ts`, ADR-0054): `const value = defineModel<T>("value", { default,
  required })` declares a `model` binding, read and written as `value.value`, as state is. The name
  is a camelCase string literal apart from the props, the other models and an event's change
  callback (`valueChange`), and the options are static (UF2028, with a safe fix that names a
  nameless model `"value"`).

  `v-model={text.value}` on a form control binds the value or checked state of the control its tag
  and static `type` make (`ModelAttribute.control`). Those are text-like inputs, number and range,
  `<textarea>`, `<select>`, `<select multiple>`, a checkbox of a boolean or, with its `value`, of an
  array, and a radio with its `value`. It takes one modifier in Vue JSX's spelling (`v-model_trim`,
  `_lazy`, `_number`).

  `v-model:value={…}` on a component binds a model it declares. A model it doesn't declare is
  UF3037, with the model it may mean. Each binds a `state`'s or a model's `.value` of the kind the
  control writes. Anything else is UF3042, with a safe fix to `v-model:<name>` on a component with
  one model.

- **Context** (`analyze.ts`, `setup.ts`, ADR-0054): a module's keys are its exported
  `const ThemeKey: InjectionKey<T> = Symbol("…")`, in its API for the resolver. Any other key is
  UF2033, a module-level error. A module imports another's keys by name.

  `provide(Key, value)` and `const theme = inject(Key, fallback)` name a key (UF2032), `inject`
  before `provide` of the same key. `inject` declares a read-only `context` binding, and a write
  through it is UF2034. A key of a ref (`InjectionKey<Ref<number>>`) is provided the ref whole, a
  `state`, `derived` or `model` binding by its name. It's injected with a fallback ref, and read as
  `count.value`.

- **Dynamic components** (`dynamic.ts`, ADR-0054): `<component is={…}>` over a literal, a
  conditional of literals or of components, or a value typed as a union of tags. The leaves are all
  tags or all components. Each tag must take the children, and at least one must take each
  attribute.

  Each attribute renders only on the tags that take it (`DynamicNode.only`, ADR-0119). Each
  component must declare the attributes and fills, and each is a `component` binding. Anything else
  is UF3044.

- **Stylesheets** (`styles.ts`, ADR-0063): a relative `.css` side-effect import,
  `import "./Card.css"`, is the sheet of the module's one component.
  `analyze(parsed, { stylesheets })` takes each sheet the resolver read, by specifier
  (`stylesheetImports(parsed)` lists them). Each comes with its file and whether the codegen scoper found `:slotted()` in it.

  The component gets the sheets in source order (`styles`) and their scope id (`scopeIdOf`: FNV-1a
  over its name and the sheets' text, never a path). Its API gets `styles: { scopeId, slotted }`.

  A module of several components is UF5001. A sheet that doesn't parse is UF5002, at the error in
  the sheet's file. A preprocessor's language is UF5003, and a sheet the resolver couldn't read
  UF5005.

  Another import of a stylesheet (for a binding, or not relative) is UF1002. The scoper in
  `compile()` checks selectors (UF5004).

- **Imports that pass through** (`pass-through.ts`, ADR-0064): an import whose specifier starts
  with one of `analyze(parsed, { passThrough })`'s prefixes (`["virtual:"]` by default) becomes one
  of the module's `passThroughImports`. Those are the modules a bundler plugin registers, such as a
  styling engine's. Every output keeps them as written: named imports, each read only as a call in
  a `class` part (an `Import` reference), or a side-effect import, whatever its suffix.

  What the analyzer classifies (the authoring API, a framework, a `.uf.tsx` or relative module)
  never passes through. A default, namespace or type-only import, a name read anywhere else, and a
  name nothing reads are UF5006. A local name a setup binding couldn't take, or a prop's, is
  UF2003.

- **The setup** (`setup.ts`): each statement before the return, in source order, as a setup item
  and a binding (ADR-0045). Those statements are `ref`, `computed`, `useTemplateRef`, `useId`,
  `const`, `let`, local functions, `watch` (a ref, a getter or an array of them, with `immediate`
  and `flush`), `watchEffect`, `onMounted`, `onUnmounted`, and the events of `defineEmits`
  (UF2009).

  A first pass declares every binding, so client code reads what's declared after it. A second
  walks each item's code in source order.

  A macro elsewhere is UF2005, and one whose result isn't bound UF2006. An early return is UF2012,
  a reserved name UF2003, and a statement the setup would only run UF1002. The types the setup's
  code writes are roots of `collectTypes`, copied as written.

  An event's name is camelCase apart from the props' names, and no Angular expression keyword,
  allowed global or `constructor` (UF2008, renamed by a safe fix). Its payload is a props type
  (UF2009), and a watcher watches a ref, a getter or an array of them (UF2020, with fixes for a
  prop and a ref's value).

  The type of state and a setup `let` is one the outputs can declare. An annotated `let` without a
  value has one that admits `undefined` (UF2021).

  A callback passed by name is UF2022, wrapped by a safe fix. A watcher's default options are
  UF1002, removed by a safe fix, and `immediate` with `flush: "post"` is UF2013. `onCleanup` is only
  called, at once (UF2013 for an immediate watcher, else UF1002).

- **Expressions and code** (`expressions.ts`, `code.ts`): one walk in three modes (ADR-0045). It
  resolves every name with `@typescript-eslint/scope-manager` and records it as a reference.
  `scope.ts` tells the setup's names, function-local names and the module's apart.

  A template expression keeps to the subset every target reads alike, Angular's template language
  included. Its names are props, the setup's bindings, list variables, expression-local arrow
  parameters and the allowed globals. A ref's value is one reference spanning `x.value`, and the
  ref alone is UF3026. Any other name is UF3020, UF3019 (time, chance, locale) or UF1002.

  Impure expressions are UF3021, and `??` and `?.` on a value that's never nullish UF3023. A
  parameter that shadows a rewritten name, takes an Angular keyword or is never read is UF3024. A
  part the walk reports without reading counts as reading every parameter it names.

  A getter and an initial value are pure code, script or class code on every target. Client code
  (handlers, callbacks, hooks, local functions) reads every global lib.dom declares. A `window`
  member whose bare name reads like the component's own is UF3020, read through `window` by a
  likely fix.

  Client code has statements, those the React Compiler can't compile included: React's output opts
  out of it (ADR-0046). It writes state as statements of their own (`Write`). A type assertion on
  the written target is UF1002, with a likely fix that removes it. Under UF2011, an arrow passed to
  a call writes in a block body, except for an `onCleanup` callback, with a fix.

  Client code emits declared events (`Emit`, UF2017). It has `if (isDev)` (`Dev`, ADR-0117): a
  top-level one is a `DevCheck` item, pure code that may read `console`. Any other read of `isDev`
  is UF2040.

  It has `await nextTick()` (`Api`), and a callback is UF2025, judged with the rules. So are
  `nextTick` used as a value and a call of it through parentheses, an assertion or type arguments,
  written bare by a safe fix.

  It reads the event parameter's members (`Event`), and has the leading `preventDefault()` and
  `stopPropagation()` calls that Vue's modifiers and Qwik's markers read. A call still leads after
  guard clauses that test only the event, which codegen's `handlerControls` reads, and after no
  other statement that may leave the body. Any other control runs in place. One after an `await` or
  in a function inside the handler is UF3033, since it runs once the event is over.

  The walk also judges what needs the syntax (ADR-0045). A change in place of a value code didn't
  build, or of what a shallow copy holds, is UF2004, a destructuring's and a loop's member targets
  included. Its fixes replace a ref's value whole. `origins.ts` tracks where each value comes from:
  a name's through every value the component's code writes to it, and what a value code built
  holds through what the code writes into it.

  A setup `let` or a template ref read where values are tracked is UF2010, and in `watchEffect` the
  rules judge it. A local function used as a value is UF2022.

  A rendered element whose structure or text code changes by hand is UF3028. So is one whose
  classes or style code changes where the template binds them. The element is a template ref's,
  the event's, a node reached from one, or an item of one's collection.

  A ref's value, a prop outside the template, or a member of either, is UF3031 when only a
  condition's narrowing (or an assignment's before it) makes it one kind of a union, and it's read
  into a local, returned or assigned whole after it. The fix reads it into a local before the first
  statement that narrows it.

  An event member React's synthetic event lacks, or the event used whole, is UF3032. A local that
  shadows a rewritten name is UF3024. The clock, chance and the locale in a getter or an initial
  value are UF3019, and a global only client code reads there is UF3020.

  A small syntactic model of value kinds (`types/`) feeds the checks that depend on what a value
  can be. The tests around a reference narrow it where it's read, as TypeScript narrows its type:
  truthiness, `typeof`, `Array.isArray`, a literal, a discriminant. This happens where every target
  keeps the narrowing (`narrowing.ts`). That file also reads the tests of the `if` statements
  around code and before it, and the nearest write before a read in its function.

  A read that relies on a condition or a write showing it, or a member path off it, present is
  marked in the IR (`BindingReference.narrowed`, ADR-0046). The mark says where that condition is:
  the read's own function or expression, a closure around it for a destructured prop, or the
  template around a handler. The template also marks a handler's read it narrows by kind.

  The mark is for the targets that read it through a call or a mirror. A compound write's target
  its operator reads is marked too (`if (count.value !== null) count.value += 1`,
  `WriteReference.narrowed`). The setup's kinds follow TypeScript's inference: a `ref` widens a
  fresh literal, and a `computed` keeps a union.

- **The rules over summaries** (`rules.ts`): judged once the setup and the render tree are lowered.
  They read every local function's summary and what the walks noted (`CodeFacts`). The summary is
  `summarize` of `@unframework.dev/ir`, and the invariants and the targets read it too.

  The rules judge the calls a template, a getter or an initial value makes of an impure function
  (UF2014), or of one that reads the clock, chance or the locale (UF3019). They judge a
  `watchEffect` reading a setup `let` or a template ref while it runs, directly or through a
  function (UF2010). An immediate watcher's callback that isn't safe on the server is UF2013.

  A watcher that reads the DOM before it updates is UF2018, with the likely fix that adds
  `{ flush: "post" }`. The globals that see what a render changes are `readsDom`'s. What follows an
  `await nextTick()` every path to it passes reads the updated DOM.

  A read before declaration in code the setup runs is UF2023. A `function` declaration is hoisted,
  and a call of one is judged by what it reads and reaches. A call of a function that touches state
  inside a callback that runs at once, and recursion, are UF2024. A `watchEffect`'s, or an
  object-valued getter's, reactive read under a condition is UF2015.

  A setup `const` that reads a prop, a ref or a `computed` is UF2007, a warning. Its likely fix
  makes it a `computed`. An authoring type in a copied annotation is UF2019, with a fix that
  removes an inferred one.

  `client-rules.ts` judges client code the targets run in different orders. `nextTick` given a
  callback is UF2025, with a safe fix that awaits it where the function can become `async`. A
  template ref read by what teardown runs, or an `async` `onUnmounted`, is UF2026. What teardown
  runs is a call, or a function passed to a call that runs it, and `removeEventListener` runs
  nothing.

  A `watchEffect` that writes a state it reads while it runs is UF2027. `suspension.ts` finds what
  runs after an `await` or in a function handed to a timer, `then`, `addEventListener` or
  `onCleanup`, written in place or held in a local `const`. It marks the references there `later`
  in the IR, and UF2015, UF2010 and every target's dependency list leave them out (ADR-0048).

  `preventDefault()` in what a passive listener runs is UF3034, with a safe fix that removes it.
  `type-queries.ts` reports a type query of a prop, a setup binding, a list variable or the
  authoring API (UF1002). The outputs respell or erase those. A function's or a handler's parameter
  is an ASCII identifier (UF2003).

- **Children** (`lower.ts`, `lists.ts`): text, expressions rendered as text (UF3016), conditionals
  and keyed lists. Conditionals are `c && X` and `?:` chains holding JSX. `||` and `??` with JSX
  are UF3025, fixed as `x ? x : …` and `x != null ? x : …` where `x` is a reference that renders as
  text.

  Keyed lists are `source.map((item, index) => <el key={…}>`, with UF3013 to UF3015, and UF3018 for
  the source and the key. `source?.map(…)` is a list whose `?.` is UF3023, or UF3018 with the fix
  `(source ?? []).map(…)`.

  Texts side by side are one text, whatever drops or flattens between them. A line feed that can
  start a `<pre>`, through conditionals and past what can render nothing, is UF3017. Text in an
  `<iframe>` is UF3003, since the parser reads it as raw text.

- **Listeners and template refs** (`listeners.ts`): Vue's names lowered to the DOM's event and one
  option, handlers that name a local function or are written in place (UF3029), and `ref={input}`
  on one element outside lists (UF3027). Another spelling is UF3004, with the rename. An event no
  element receives alike is UF3006.

  A handler in a list, or one that reads a value a condition around it narrows, is one call
  Angular's template statements read. Writing that value is no read. Svelte 5.57.1's five
  handler-dependent accessibility rules judge an element's listeners (`a11y.ts`, UF3030), on the
  source's listeners, its tables Svelte's own.

- **Teleport** (`teleport.ts`, ADR-0098): `<Teleport to>`, the authoring API written only as a
  tag, recognized by its import's binding. It's lowered to a `Teleport` node around its one
  element, and `to` is decoded as JSX decodes an attribute. The element is checked where the
  teleport is (UF3003 for an element its place doesn't permit).

  `to` is a static selector (UF3053), and the content exactly one element (UF3054). Another
  attribute is UF3035, `key` UF3014 and `ref` UF3046. A spread, a list's element, a teleport inside
  an `<svg>` and `Teleport` used as anything but a tag are UF1002. A component whose whole render
  is a teleport is a root of kind `other`, wrapped in a fragment.

- **Transition** (`transition.ts`, ADR-0100): `<Transition name appear>`, the authoring API written
  only as a tag, recognized by its import's binding. It's lowered to a `Transition` node around its
  one element or one conditional of elements. `name` is a string literal with no whitespace, `"v"`
  by default, and `appear` a literal (UF3058).

  The child is one element, or one conditional whose every branch is one element or nothing
  (UF3057). Another attribute is UF3035, `key` UF3014, `ref` UF3046 and a directive UF3056. A
  spread, a transition anywhere in a list's body and `Transition` used as anything but a tag are
  UF1002. A component whose whole render is a transition is a root of kind `other`, wrapped in a
  fragment.

- **Async setup** (`setup.ts`, ADR-0101): an `async` component, whose top-level
  `const user = await …` lowers to an `Await` item with an `awaited` binding. Any other `await` at
  the top level of the setup is UF2038. An `await` after another setup item, and an awaited
  expression that reads a setup binding but an earlier awaited one, is UF2039. `api.ts` sets
  `ComponentApi.async` when the setup awaits, and an async candidate of `<component is>` is UF1002.
- **Directives** (`directives.ts`, ADR-0099): a top-level `const vName = defineDirective<T>({ … })`
  of a `.uf.tsx` module, or a `.uf.ts` module's named export, lowered with its method hooks. The
  hooks' code reads their parameters, client globals and the module's constants and value imports.
  `v-name={value}` on an element lowers to a `Directive` attribute. The constants an in-file
  directive reads become the bindings of each component that applies it.

  A definition outside that form is UF2037, and a name no directive has UF3055. A directive on a
  component, `<Teleport>`, `<Transition>` or `<component is>`, without a value or with a value
  built in place, is UF3056. An argument, a modifier and a spread's key are UF1002.

  A directive in a list's body, or in a scoped fill with a value that reads the fill's props,
  lowers as any other (ADR-0108). A setup name that shadows a directive is UF3024.

  `directiveValueQueries` names each directive's value for the type oracle, from the syntax. A
  value the oracle's answer (`AnalyzeOptions.directiveValues`) says isn't of the directive's `T` is
  UF6007, at the value (ADR-0109). Without an answer, no value is checked.

- **Raw HTML** (`raw-html.ts`, ADR-0097): `innerHTML={markup}` lowered to a `RawHtml` attribute,
  with its warning (UF3051), on an HTML element that holds content and has no children (UF3052),
  from a string only (UF3018). A static string reads alike in JSX and in JavaScript, as a static
  prop's does.
- **Attributes** (`attribute-names.ts`, `attributes.ts`, `enumerated.ts`, `class.ts`, `style.ts`,
  `aria.ts`): name checks first, whatever the value. Then come static values, literals in braces
  (written statically, UF3004), bindings, `class` parts, `style` declarations and spreads.

  A binding's kinds must fit the attribute, and every typed target's element types accept its
  values (UF3018: an enumerated attribute's tokens, a string where a target types one).
  `@unframework.dev/parser` parses the `style` declarations. What the targets can't keep apart is
  UF3022.

  The spreads are of objects whose keys a type declares: a prop's, a list's item's, or a setup
  value's whose type is written as an annotation or as `ref`'s type argument, read from its shape. A
  spread that reads any setup value whose type isn't written so, its source or a condition's, is
  UF1002. One that reads a setup value whose type doesn't resolve in full is UF3048.

  A spread records whether its object may be nullish where it renders (`spread-source.ts`). Its
  kinds say whether its type may be, and the conditions around it narrow it as every target's
  checker does. A test the compiler doesn't follow is UF1002, and a source the conditions show is
  absent UF3004.

  A bound `value` that may be nullish on the elements whose `value` some targets set as a property
  (`NULLISH_VALUE_ELEMENTS`) is UF1002.

Every fix leaves exactly the diagnostics that had none once all are applied (the harness's L1). The
tests check that for each fix, for each pair that can meet, and over random mixes.

## Tests

`pnpm --filter @unframework.dev/analyzer test`. Besides the rules' own tests, the conformance tests
run the tools the rules stand for. The tools are parse5 for the HTML parser's repairs and SVG
adjustments, and Svelte, Vue and Angular for element and attribute tables, ARIA warnings and
Angular's security schema. Babel, oxc and esbuild cover JSX text, and Angular's template parser runs
over a seeded fuzz of every accepted expression form.

`types-conformance.test.ts` runs `tsc` (the executable, never the API) over probes of every
attribute of every element. It checks them against Vue's, React's, Solid's, Qwik's, Svelte's and
Astro's element types, resolved from the target packages, under the names each target prints. What
the analyzer accepts in a binding, every target's types accept. Every name it accepts, the
authoring types and React's declare, and so do Vue's, but for the ones the Vue target binds as an
object (`VUE_UNTYPED_ATTRIBUTES`, ADR-0147).

`kinds-conformance.test.ts` pins the setup's kinds against TypeScript's inference.
`events-conformance.test.ts` pins the IR's event vocabulary against the authoring types, lib.dom and
React's synthetic events. `a11y-conformance.test.ts` pins UF3030's tables against Svelte's, and its
verdict on every HTML element against Svelte's compiler, with each handler, role and `tabindex` its
rules read. The IR holds the tables both read (`UNDECLARED_ATTRIBUTES`, `UNBINDABLE_ATTRIBUTES`,
`RESERVED_TYPE_NAMES`, `CSS_PROPERTIES`), so `checkInvariants` rejects the same.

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
