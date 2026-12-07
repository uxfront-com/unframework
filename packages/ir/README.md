# @unframework.dev/ir

The Unframework intermediate representation: what the analyzer knows about a `.uf.tsx` module, as
plain, versioned, schema-validated JSON (plan §5.3).

- **Types:** `UfModule` holds a module's components, its exports and the local type declarations
  their props, events and setup use. `UfComponent` holds the props, the props parameter, the events
  `defineEmits` declares, the bindings, the setup and a render root. That root is an element or a
  root `Fragment`.

  The render nodes are `Element`, `Text`, `Interpolation`, `If` and `For`. The attribute kinds are
  `Static`, `Bound`, `Class`, `Style` and `Spread`, the listeners and template refs, `Event` and
  `Ref`, and an element's markup, `RawHtml` (ADR-0097).

  A binding is a prop, a loop variable, a `ref` (`state`), a `computed` (`derived`), a template
  ref, a setup `const`, function or `let`, or `emit`, and each one goes by its `name@offset` id.
  The setup is a list of items in source order: `State`, `Derived`, `TemplateRef`, `Id`, `Const`,
  `Variable`, `Function`, `Watch`, `WatchEffect` and `Lifecycle` (ADR-0045), and `DevCheck`, a
  top-level `if (isDev) { … }` (ADR-0117).

  An `Expression` is a template's source text at its span. Every identifier in it resolves to a
  binding or an allowed global. Setup `Code` also resolves writes, emits, `nextTick`, `isDev` as an
  `if`'s test (`Dev`) and a handler's event members.

  A `FunctionCode` keeps a function's parameters, flags and body apart, for the targets that print
  it from its parts. A ref's value is read as `count.value`, and its reference spans all of it.

- **Composition (ADR-0055):** a module's `imports` of other `.uf.tsx` modules, each with the
  `ModuleApi` the compiler's resolver returned (ADR-0053), and its injection `keys`. A component
  has `slots`, `exposes` and `inheritAttrs`. A slot is `repeated` where the component may render it
  more than once at a time. It's `inFill` where the component renders it inside a fill a child
  renders, and both flags sit in its declaration and its API (ADR-0126, ADR-0128).

  Composition adds the render nodes `Component`, `SlotOutlet` and `Dynamic`. `Dynamic` is
  `<component is>`, with `only`, the attributes only some of its tags take (ADR-0119). A
  `ComponentApi.root` of `"dynamic"` comes with its `rootTags`. A component node takes the props'
  rest, `Rest`, where a component spreads it there (ADR-0136), and `ComponentApi.restRef` marks a
  component whose ref holds that child's element.

  The render node `Teleport` is `<Teleport to>`: one element mounted elsewhere (ADR-0098). The
  render node `Transition` is `<Transition name appear>`: Vue's classes on one element or one
  conditional of elements (ADR-0100). The `Directive` attribute and a module's `directives` each
  carry their hooks' code (`v-focus-trap={open.value}`, ADR-0099).

  Composition also covers a list's body that is a component, a component's attributes (`Prop`,
  `Listener`, `ModelBinding`, `Class`, `Style`, `Ref`) and fills, and an element's `v-model`
  (`Model`). It adds the setup items `Model`, `Provide` and `Inject`, the binding kinds `model`,
  `slots`, `slotScope`, `context` and `component`, and a slot's presence (`Slot` references). The
  analyzer lowers none of it yet: M3's lanes do.

- **Async setup (ADR-0101):** the setup item `Await` (`const user = await loadUser(props.id)`) and
  its binding kind `awaited`. The item's `value` is the awaited expression without `await`. An
  `awaited` binding is a read-only constant. `ComponentApi.async` is set when a component's setup
  awaits, so a parent in another file knows.

- **Styles (ADR-0063):** a component's `styles`, the sibling stylesheets it imports, and its
  `scopeId`. Each stylesheet comes with its specifier, its text and its span. A child has
  `ComponentApi.styles`, its scope id and whether its sheets use `:slotted()`.

  A module's `passThroughImports` are its imports of any module that is neither relative nor
  absolute (a styling engine's `virtual:` modules, ADR-0064). A template reads their names through
  `Import` references. Styles also cover the forms ADR-0038 and ADR-0039 defer: a `style` bound to
  one value (`StyleAttribute.value`), a `class` part that may be an array or an object
  (`DynamicClass.collection`), a spread's `style` key and vendor-prefixed properties, which the
  analyzer lowers since ADR-0065.

- **Cross-file types, generics, composables and shared modules (ADR-0067 to ADR-0070):** a
  module's `typeImports` and `typeExports` (type re-exports, and exported types no component
  reaches). A module also has its `moduleImports` of values from relative `.ts` modules and its
  top-level `constants`. Components read them through `import` and `moduleConst` bindings.

  A `.uf.ts` module has `composables`, each a `UfComposable`: type parameters, parameters of a
  `value`, `getter` or `callback` kind read through `argument` bindings, a setup and the members it
  returns. A component has `typeParameters`, and a child has its own in
  `ComponentApi.typeParameters`. A prop's `declaredBy` says another declaration declares the
  member. The prop's type is then that file's text at the props annotation's span.

  The IR keeps the names a slot's props, an API member and a key reference (`references`). It keeps
  the literals of a child's prop whose alias names a union of them (`ApiMember.literals`), for
  UF3039. A `.uf.ts` module's `ModuleApi.composables` (`ComposableApi`, with `hasEffects`) are
  imported by `Composable` names. The `Use` setup item is a composable's call whose members are
  `usedState`, `usedDerived`, `usedFn` and `usedConst` bindings.

  Every new field is absent when empty. The analyzer fills all of them, and every target emits
  them, each composable through the target's `emitComposable`.

- **Builders:** one per type (`createModule`, `createComponent`, `createElement`, `createFor`,
  `createExpression`, `createCode`, `createWriteReference`, `createFunctionCode`,
  `createStateItem`, `createEventAttribute`, …). They write keys in the order of the types. That's
  the order of every `ir.json` snapshot. They leave an absent optional field out.

- **Visitors:** `walk`, `childrenOf`, `collectFeatures`, `expressionsOf`, `codeOf`, `functionsOf`
  and `spansOf`. `walk` visits every container, the root fragment included. `collectFeatures`
  collects node, attribute, binding, setup item, handler, watch source and code reference kinds,
  and the coverage gate reads them.

  `expressionsOf` gives every template expression of a component with its JSON Pointer. `codeOf`
  and `functionsOf` give the setup's and the handlers' code and functions, each with the context it
  runs in: `pure` for what the setup evaluates, `client` for what runs in the browser. `spansOf`
  gives every span of a module.

  `summarize` says what each local function does, itself and through the functions it calls:
  writes, emits, reads, calls, `nextTick`, `await`, template refs, setup `let`s, client-only
  globals, and whether it escapes as a value. The analyzer, the invariants and every target judge a
  call by it. The IR holds no summary a plugin could falsify.

  `summarizeTracked` leaves out the references marked `later`: those in a function client code
  hands to a timer, `then`, `addEventListener` or `onCleanup` (ADR-0048). The rest is what a
  `watchEffect` tracks. Every target lists that as its dependencies.

- **Schema:** `irSchema` (also `@unframework.dev/ir/schema.json`), generated from the types with
  `pnpm --filter @unframework.dev/ir generate`. A test fails when it's stale. `validateModule`
  checks a value against it without dependencies, and the compiler checks what plugins return with
  it. A node's `kind` picks its branch of a union, and a key set to `undefined` is absent, as in
  JSON.

- **Invariants:** `checkInvariants` checks what the types document and the schema can't say.
  Component and export names are names every target can write. Elements are HTML elements a
  component can render, and SVG elements inside an `<svg>`.

  An element's attributes are its own, and each is set once across every kind. A spread's `class`
  merges with the element's. `true` goes with exactly the HTML boolean attributes. A `class` is
  canonical, and a `style`'s declarations don't overlap.

  The IR holds nothing the targets render differently (`portability.ts`), bound or static. It
  holds no code or document the compiler can't analyze (`srcdoc`, `javascript:` URLs, `data:` URLs
  a frame loads). Text sits where every target renders it alike, with only characters HTML keeps.

  Props are ones every target can declare, with static defaults, and a local `Props` appears only
  as the props type of every component its props reach. Stylesheets appear only in a one-component
  module, with a scope id exactly when there are any. Pass-through imports bind names no other
  import binds, and only a template reads them.

  Bindings are in scope. Code fills its span (a prop in the object form as the parameter's member,
  a ref's value as `name.value`). A read's narrowed paths (`narrowed`, ADR-0046) are each the read
  or a member path off it.

  A path is narrowed by the template only in a handler's code, and across a closure only as a
  destructured prop's own read. A write has a narrowed target only where its operator reads it
  (`+=`, `++`). `checkInvariants` checks the shapes of conditionals, lists and fragments. Loop
  variables are ones no target's rewrite captures, keyed by their own list's item or index.

  For the setup (ADR-0045 to ADR-0049), items come in source order, each declaring one binding of
  its kind. Each is named apart from the component's other names and from what the targets
  reserve. Code runs where it may.

  Templates and what the setup evaluates write, emit and await nothing, and read no template ref
  or setup `let`. They call only pure local functions, a getter only those that read static
  values, and they read only what is declared before them.

  Writes go to a `state`, a `model` or a `let`, and emits to a declared event with as many
  arguments as it takes. Both happen in client code only. An immediate watcher is safe on the
  server, and DOM reads come only after the DOM updates. Functions have the parameters their role
  takes.

  Listeners take an event of the vocabulary, with one option at most. Their handlers use only the
  event members every target's event carries, and list their leading `preventDefault()` and
  `stopPropagation()` calls. Each template ref is attached by one element outside any list and
  Angular's literal region.

  For composition (ADR-0055), a component element names exactly one imported or local component.
  Each prop, listener, model and fill names a declaration of its API. A slot outlet, a slot's
  presence and a forwarded fill name a declared slot. A model's binding is a `state`'s or a
  `model`'s `.value`.

  An injected value is never written. A `Dynamic` node's candidates are all tags or all
  components. With tags, each tag keeps the node's attributes and children as an element. A
  `Teleport` (ADR-0098) holds exactly one element, outside SVG, and its `to` isn't empty.

  A `Transition` (ADR-0100) holds one element, or one `If` whose every branch holds one element or
  nothing, outside a list's body. Its `name` has no whitespace. No `Await` follows another setup
  item. An `Await`'s value reads only props, module values, globals and earlier `awaited` bindings
  (ADR-0101).

  A `Directive` names a directive the module declares or imports, once per element, in a list's
  body too (ADR-0108). A directive's hooks read their own names, client globals and the bindings it
  lists (ADR-0099). Slots, exposed functions and models are declared once, and a model is named
  apart from the props.

  `provide` and `inject` name a key the module declares or imports. A key of a ref
  (`InjectionKey<Ref<number>>`, ADR-0054) is provided, or injected with a fallback, as a `state`,
  `derived` or `model` binding by its name. Its injected binding is read as `x.value`. A
  `v-model`'s control is one its element has.

  For M5's contract (ADR-0067 to ADR-0070), a prop another file declares is exempt from the
  source-slice rule. Type parameters, a slot's references, and the names the type and value
  imports, exports and constants bind are identifiers, each once. A constant's code reads only pure
  globals, the other constants and the value imports.

  An `import` or `moduleConst` binding is one the module declares, and only a composable declares
  an `argument`. A `Use` item calls an imported composable with an argument of each parameter's
  kind. It destructures members its API returns into bindings of their kinds and copies
  `hasEffects`.

  A composable's ref is read as `x.value`, and its function where the setup evaluates code only
  when pure. A composable's setup keeps a component's rules, with its arguments, its items and the
  members it returns. The compiler emits from no module that breaks one, a plugin's included. It
  also checks itself that a plugin's code is the analyzer's.

- **Portability facts:** what the targets render differently from the same markup
  (`portability.ts`). They cover elements Vue doesn't know, template syntax, attributes a framework
  acts on or sets as state, `contenteditable` with children, empty URLs React drops, whitespace
  Svelte drops, attributes Angular can't bind, text the parser moves or drops, and the root
  elements tied to their parent that Angular's host breaks (`CONTEXTUAL_ROOT_ELEMENTS`).

  The analyzer reports each at its source, and the invariants reject them in any IR. The exception
  is a bound `value` that may be nullish where some targets set the property
  (`NULLISH_VALUE_ELEMENTS`). Only the analyzer can tell that, since the IR holds no kinds.

- **Vocabulary:** the HTML elements, attributes and content-model facts the analyzer validates
  against, and the printers and targets lay out by (`html.ts`). They come with the boolean
  attributes a value can be bound to and the attributes React and Qwik type as numbers. The SVG
  elements and attributes are case-exact (`svg.ts`).

  The CSS facts are unitless properties, shorthands as Chromium expands them, and what a static
  value may hold (`css.ts`). The DOM events a listener may take come with their interfaces, the
  window's and the unsupported ones apart. With them are the events a listener may be passive on,
  and the event members every target's event object carries for each (`events.ts`: `DOM_EVENTS`,
  `PORTABLE_EVENT_MEMBERS`, `PORTABLE_EVENT_INTERFACES`).

  The globals each context may read are `ALLOWED_GLOBALS` in templates, `PURE_GLOBALS` in what the
  setup evaluates and `CLIENT_GLOBALS` in client code. `CLIENT_GLOBALS` is every name lib.dom
  declares (`LIB_DOM_GLOBALS` in `browser.ts`), except the `window` members read only through
  `window` (`WINDOW_MEMBER_GLOBALS`).

  The vocabulary also has the `BROWSER_GLOBALS` and `SCHEDULING_GLOBALS` a server-safe watcher may
  not read, and `readsDom`, the reads that see what a render changes. The reserved prop, parameter
  and setup binding names are in `names.ts`. Its tables are maps, read with names from the source.

  `ID_REFERENCE_ATTRIBUTES` and `idReferencesIn` are how the analyzer and the tests' normalizer
  both find id references (the generated-id prefix, ADR-0031). `listBoxSize` reads a `<select>` as
  HTML does. A single-selection list box with an option a drop-down would select starts with none
  selected (the `listbox` capability). What's known only at run time counts as one.

The IR has no dependencies and imports nothing from TypeScript: it's pure data. The tables say
where each comes from. The analyzer's conformance tests check them against the frameworks and
parse5.
