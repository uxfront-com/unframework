# @unframework.dev/codegen

The target kit (plan §5.8): everything a target needs to emit idiomatic code, and nothing
framework-specific.

- **`defineTarget`** and the `Target` interface: `name`, `framework`, a capability matrix,
  `emit(component, context)` and `emitComposable(composable, context)`. `emitComposable` emits a
  `.uf.ts` module's composable as its own module (ADR-0069). Every built-in target has
  `emitComposable`. It's optional for a third-party target: `compile()` reports UF1002 for a
  composable of a target without it.

  The `context` gives `helper(file, contents, from)`. It puts a helper in its shared module,
  `_unframework/<file>` at the root of the output tree, and returns the relative path the output at
  `from` imports it by (ADR-0121). `createHelperModules` is what `compile()` collects them with,
  and a test that emits without `compile()` may use it too. A target that never calls `helper`, or
  gets a context without it, prints its helpers inline.

  The matrix has a cell for every name in `CAPABILITY_NAMES`. There's one per IR node and attribute
  kind (`element`, `text`, `interpolation`, `conditional`, `list`, `static-attribute`,
  `bound-attribute`, `class-binding`, `style-binding`, `attribute-spread`, `raw-html`). Then come
  `props`, a root `fragment`, `svg`, `listbox`, `interactivity` (listeners, template refs,
  watchers, `watchEffect` and lifecycle hooks), a listener's options (`event-capture`,
  `event-once`, `event-passive`), DOM semantics (`event-semantics`), an event control that runs on
  more than the event (`conditional-event-control`), `use-id`, `next-tick` and `late-prop`.

  A `late-prop` is a prop the parent passes only after the component mounted, and a derived value
  or a watcher reads it. The matrix also has composition's cells (ADR-0055): components and their
  events, the slot forms, models and `v-model`, fallthrough, `expose`, context and dynamic
  components, and a root element HTML ties to its parent (`contextual-root`). A component without
  composition may need that last one too.

  `compositionUse` finds where a component first uses composition, in source order. Until a
  target's M3 lane lands, its `emit` reports UF1002 there and emits nothing for it. Vue emits all
  of composition.

  M5's capabilities (ADR-0068, ADR-0069) are a generic component (`generic-components`), a scoped
  slot whose props name a type parameter or a fill of one (`generic-slot-props`), a composable's
  call (`composables`), and one whose composable runs code in the browser
  (`composable-effect-order`). `composable-effect-order` refines `interactivity`.

  `composableUse` finds where a component first calls a composable or reads what a module or a
  composable gives it, in source order. A target that can't emit them reports UF1002 there and emits
  nothing for it. Every built-in target emits them.

  Each cell is `native`, `emulated` with the name of the helper the target emits, or `unsupported`
  with a portability diagnostic. The helper is shared in `_unframework/` or inline (React's `cx`
  for `class-binding`, ADR-0121). A target declares in its matrix what it can't render exactly
  (P4, ADR-0033).

  `requiredCapabilities` derives what a module uses from its IR, with where each capability is
  first used. The order is each component's props, then its setup items through the exhaustive
  `SETUP_ITEM_CAPABILITIES`, then its render tree. The compiler's capability check and the
  render-parity tests read it.

  `BEHAVIOURAL_CAPABILITIES` change what code does in the browser, or the cascade (`sheet-order`),
  and not the markup that renders. That's why the render-parity tests compare a case that uses one
  its target leaves unsupported as any other (ADR-0033, as amended by ADR-0047, ADR-0063, ADR-0069
  and ADR-0095). `CAPABILITY_PREREQUISITES` names what each refines (`interactivity`). The compiler
  reports that prerequisite alone where the target lacks it.

- **The scoper** (`scopeStylesheet(file, source, scopeId)`, ADR-0063): a component's sheet,
  scoped once with Vue's algorithm. It's Vue's scoped plugin ported onto postcss and
  postcss-selector-parser. Those keep the sheet's own text, so only selectors and keyframe names
  change and every declaration stays as written.

  lightningcss checks that the sheet parses (UF5002 otherwise, an unknown at-rule included).
  `data-uf-<scopeId>` goes after the last simple selector that isn't a pseudo-class or
  pseudo-element.

  `:deep()`, `:slotted()` (`data-uf-<scopeId>-s`) and `:global()` read as Vue reads them. The rules
  of grouping at-rules and nested rules are scoped in place. `@keyframes` names take the id as a
  suffix, with `animation` and `animation-name` rewritten to match.

  Its tests compare each rewrite, byte for byte, with `@vue/compiler-sfc`'s
  `compileStyle({ scoped: true })`, except where Vue's own output doesn't parse. It reports UF5004
  where Vue would scope a selector into one that matches nothing, or drop part of it.

  Those selectors are `:root`, `html` and `body` outside `:global()`, `:host`, a namespace prefix,
  a misused or empty scoping pseudo-class, an empty `:is()`, and a selector that tells an empty
  `class` or `style` from none (ADR-0044). That pseudo-class case includes `:slotted()` in a rule
  with nested rules or under `:deep()`, and a selector beside a `:deep()` one in a rule with nested
  rules.

  The shared builders print the scope attributes (`data-uf-<scopeId>=""`, `scope.ts`). They go on
  every element of a styled component and on a child component's tag (the child-root rule).

  With the module (`JsxContextOptions.module`, `MarkupOptions.module`), the builders also print the
  `-s` of each child whose sheets use `:slotted()` on the elements and component tags of the content
  filled into it. They read a child's sheets through the resolver's API (`childStyles`) or the
  module's own sheets. A target owns how its child takes them.

  `formatOutput` keeps an emitted `.css` sheet as printed.
  `requiredCapabilities` derives `scoped-styles` and `sheet-order` at a component's first sheet,
  `child-root-scope` at a child a styled component renders, and `slotted-styles` at a fill of a
  child whose sheets use `:slotted()`. It reads that from the child's API (`styles.slotted`), or
  from the scoper's reading of a component's own sheets.

- **Event controls** (`handlerControls`, `ownControls`, `eventCalls`, `handedControls`, ADR-0047):
  the `preventDefault()` and `stopPropagation()` calls a target can run as the event is
  dispatched, when it runs them apart from the handler (Qwik). They're read from the body by the
  IR's event parameter. Those are the calls at the top of a template listener. The top is its
  leading statements, and each of them is a control or one of the forms below.

  One is an `if` without `else` whose test reads only the event, around one control or one call.
  Another is a guard clause whose test reads only the event (`if (event.key !== "Enter") return;`).
  Its test counts as one of the tests of what follows, `negated`.

  The last is a call of a local function that makes a control. The call is read through `void`,
  `await`, type assertions, and `&&`, `||` and `?:` on a test of the event. It runs under those
  tests, and the function's own top is lifted the same way.

  A test that reads what a control changes (`event.defaultPrevented`, `cancelBubble`,
  `returnValue`) is no test of the event. No control after code that reads one is lifted.

  Every other control, and every other call of a function that makes one, is `unliftable`.
  `requiredCapabilities` derives `conditional-event-control` at each one. It also derives it at a
  `once` listener whose control runs under a condition or on an element listening to the event in
  both phases. The same goes for a capture listener with a control where an element of the component
  listens to the event in both phases.

  Some local functions make a control and capture something of the component.
  `requiredCapabilities` derives the capability where client code hands one to anything but a call
  that never runs it (`removeEventListener`, `clearTimeout`). It does the same where client code
  calls one outside a template listener's top, or makes a control in a callback after a call of
  such a function (`handedControls`).

- **Expressions and setup code** (`rewriteExpression`, `rewriteCode`, plan §5.4, ADR-0045): IR code
  keeps its source text. A target prints it by splicing its own spelling of each reference at the
  reference's span, and it expands a shorthand property whose spelling changes.

  The spellings are its `RewriteRules`: Solid's `props.label`, and Angular's `this.label()` in a
  list's `track`. A `track` reads no template variable. Elsewhere Angular reads the
  `@let label = this.label();` it declares, as written.

  Each rule gets the site the code is printed for (`render`, `key`, `pure` or `client`) and the
  reference, a local function's call flag included. Setup code adds structural references: a
  `write` or an `emit` hook replaces a whole write or call of `emit`. It does that once the
  references in its value or arguments are rewritten, nested ones first
  (`timer = setInterval(() => count.value++, 1000)`).

  Its replacement is parenthesized where it couldn't stand as a statement or an arrow's body.
  Without the hook, the write keeps its form, with its target spelled as a read (`count += step`).
  `writtenValue` gives the value a write stores, with the operands parenthesized as its operator
  needs (`count * (a + b)`), for a setter. `api` and `event` rules spell `nextTick` and an event
  parameter's members.

  Everything else stays as the author wrote it: literals, spacing and comments. Code is never
  re-printed from an AST, since oxc-codegen writes `1000` as `1e3` and drops comments.
  `parseExpression` and `parseStatementsSource` (through `@unframework.dev/parser`) only check that
  code is one expression or a list of statements, and give its AST with offsets relative to the
  code.

  `codeKind` says which of the two a component's piece of setup code is (a function's block body
  is statements). `needsParentheses` says whether code needs parentheses in a slot (an operand, a
  conditional's test, an argument). `referencedBindings` gives the bindings the printed code reads,
  handlers and setup code included unless `includeClient` is `false`. That's how targets leave out
  an unused destructured prop or list index (L5) and keep one only a handler reads.

  `liveBindings` and `liveTypes` give what a target that prints no client code (Astro) still
  needs. They follow the template's reads through the setup's declarations and the type
  declarations they name.

- **Functions** (`functionText`, ADR-0045): a function the source writes, printed from its parts
  with its body rewritten for a site. It prints as an arrow, or with a name as a `function`
  declaration. The declaration returns an expression body. An object literal or a sequence body
  goes in parentheses.

  `parameterText` prints a parameter as written (rest, optional, pattern, type, default).
  `functionBodyText` prints a body as statements for a function a target builds (a method).
  `handlerText` prints a listener's handler: a named one as the rules spell its function, an
  inline one as an arrow.

- **State kinds** (`isPrimitiveState`, ADR-0046): whether a state is known to hold a primitive.
  It reads that from its type argument (keywords, literal types, unions of them, a local alias of
  them) or its initial value.

  The initial values that count are literals, templates, operators, a read of a primitive prop,
  constant or state, a `computed` by its type argument or its getter's value, a `.length`, and a
  call. The call is of a setup function with a primitive return type, of a pure global that
  returns one (`Number`, `String`, `Math.*`, `parseInt`, …) or of a method that does (`trim`,
  `toFixed`, `join`, `includes`). `slice`, `at` and `concat` count on a primitive receiver only.

  A target whose state proxies an object deeply declares any other state shallow (Svelte's
  `$state.raw`, Vue's `shallowRef`): state is replaced whole (ADR-0008), and a shallow value is
  the source's own object.

- **JS and JSX:** ESTree builders (`js.*`) printed with oxc-codegen (`printModule`,
  `printProgram`, `printExpression`). The builders cover object and array patterns, type
  annotations and type arguments, class fields and methods with modifiers, a constructor and
  `implements`, async functions and arrows, members and optional chains, `this`, `new`, `await`,
  assignments and updates, `if`, operators, JSX elements, fragments and spreads.

  Code copied from the source enters an AST only through `Placeholders`: an expression, a type, a
  parameter or a list of statements. The last ends in a semicolon it may lack. Each is spliced as
  written once the module is printed.

  Code can also go in as text joined between printed pieces. `printComponentModule` prints a JSX
  target's file as its imports, the copied type declarations, the component and the helpers it
  prints inline.

  `jsxNode(node, jsxContext(…))` writes any render node as JSX. Its defaults are React's.

  Conditionals are ternary chains ending in `null`, never `&&`. Lists are `.map` with the `key`
  first and the index only when read. Several nodes go in `<>…</>`. Expressions are `{expr}` and
  `name={expr}`.

  Class parts are an array. Style objects have camelCase keys. A spread is one attribute per
  declared key, its `class` merged into the element's.

  A listener is `onClick={handler}` with `Capture` for the capture phase (`jsxHandler` prints the
  handler for the `client` site). A template ref is `ref={input}`.

  A `JsxDialect` overrides these defaults for attribute names, expressions, conditionals, lists and
  each attribute kind, listeners and template refs included. A listener's names and options are each
  framework's own.

  Attributes print in source order. A dialect whose framework writes them in that order sets
  `writesInOrder`, and a slider's `v-model` then prints after its bound `min`, `max` and `step`
  (ADR-0170). The browser fits a value to the bounds it has when the value is set.

  A component element (`jsxComponent`, ADR-0053, ADR-0054) prints its props as `label="Name"` or
  `tone={tone}`, and its listeners as `onClear={handler}`. Its `class`, `style` and `ref` go through
  the element hooks.

  The default slot's fill becomes its children, and any other fill a prop named like its slot. A
  scoped one is `item={({ item }) => …}`, its parameter as written (`jsxFillValue`), which only React
  keeps: Solid's reads one parameter (ADR-0184). The dialect overrides each (`componentTag`,
  `propAttribute`, `componentEvent`, `fillAttribute`).

  Where the targets differ entirely there's no default, and a dialect that meets the construct
  without its hook throws: `slotValue`, `slotOutlet`, `modelAttribute`, `modelBinding`, `dynamic`,
  `teleport`, `transition`, `component` and `directiveAttribute`. `slotValue` is a component's own
  slot as a value, the one a forwarded fill passes on. `slotOutlet` is where it renders a slot, and
  `jsxSlotProps` gives its props.

  `modelAttribute` is a control's `v-model`. `modelBinding` is a component's `v-model:<name>`.
  `dynamic` is `<component is>`, and `jsxDynamic` prints it as an element of the name a target gives
  it.

  `teleport` is `<Teleport to>` (ADR-0098). The markup printer prints its one element as a root's,
  outside every element around it.

  `transition` is `<Transition>` (ADR-0100). React, Solid and Qwik print it through an inline
  helper. A markup dialect wraps the child in a `transition` piece, Vue's `<Transition>`. It marks
  its element, or each branch's, with `transitionAttributes`, Svelte's `in:` and `out:` or
  Angular's directive, given the branch's index and the code of the branch shown.

  `component` is an optional hook that prints a child component's pieces around it, like Vue's
  `<Suspense>` around an async child (ADR-0101). `childIsAsync` tells when a child is async.

  `directiveAttribute` is `v-name={value}` (ADR-0099). Each JSX target composes it with the
  element's ref its own way. A markup dialect writes Vue's `v-focus-trap`, Svelte's `{@attach}` or
  Angular's `[vFocusTrap]`.

  `directives.ts` prints a directive's hooks and the module text its own module copies.
  `readsElementScope` says whether a directive's value reads a list's row or a scoped fill's props.
  React and Qwik then take those from each element (ADR-0108).

  `directive-runner.ts` prints the inline `runDirective` for Angular and Qwik. It runs them as their
  element comes into the document and leaves it.

  `hook-queue.ts` prints the `queueHook` helper, shared in `_unframework/` or inline (ADR-0121). It
  runs the hooks in Vue's order on the targets whose own order differs. Text goes through
  `jsxText`, the JSX escaping contract (ADR-0030). Text stays raw only when every JSX transform
  and formatter keeps it as written, and never where a formatter could start a line with `//` or
  `/*`.

- **Rendered values as one string** (`src/js/text.ts`), for a target whose framework takes one
  string where the source has several parts (React's and Qwik's SVG `<title>`, ADR-0040).
  `textTemplate` joins texts and expressions into a template literal, escaped so the string is
  exactly the text. `nullishText` writes a value as an interpolation renders it.

  It adds `?? ""` only where `syntacticNullishness` says the value may be nullish, since `??`
  elsewhere fails L4 (TS2869, TS2871). `syntacticNullishness` is TypeScript's own reading, checked
  against tsgo in the tests. `nullishText` writes a nullish `??` fallback as `""`, and nothing for
  a value that always renders nothing (`isAlwaysNullish`). Which parts to join and which values
  are already text stay the target's.

- **Markup** (`src/markup/`, plan §5.8, ADR-0026): `printMarkup(render, dialect, { component,
  rewrite })` prints a component's root element or fragment, every node and attribute kind.
  There's a dialect per template language (`vueDialect`, `svelteDialect`, `angularDialect`,
  `astroDialect`, and `htmlDialect` for static HTML).

  The generic printer (`markup/printer.ts`) walks the IR. It spells each expression with the
  target's `RewriteRules`: a list's key for the `key` site, a handler for the `client` site. It
  reads a spread key by key (its `class` merged into the element's), and it lays out lines.

  Each dialect (`markup/<language>.ts`) decides how its language writes text, interpolations, bound
  attributes, class, style, conditionals, lists, listeners and template refs. For listeners and
  template refs, that's Vue's `@click.capture="…"` and `ref="…"`, Svelte's `onclickcapture={…}` and
  `bind:this`, and Angular's `(click)="…"` and `#name`.

  Angular's listener runs the statement its target supplies through `MarkupOptions.handler`. Astro
  writes nothing, since it's `inert`. A listener option a language can't write throws, for its
  target to write.

  Each dialect also escapes code, a listener's statements included, for what its template scanner
  reads inside it. For Vue, that's `}}` and character references. For Angular, it's the lexers,
  whose literals the dialect re-prints and whose comments it drops.

  Angular's dialect escapes a regular expression's quotes, `;`, lone parentheses and `//` for them.
  Svelte and Astro read balanced JavaScript.

  A dialect may also rename an element whose content its language reads by name (`elementName`:
  Angular's `<svg:title>`). Vue's attributes follow `vue/attributes-order` (`ref` with `key`,
  listeners last).

  Components and slot outlets (ADR-0053, ADR-0054) print through the printer and the dialect's
  hooks. The printer writes a component's props, listeners, `class`, `style` and `ref`, and lays out
  its content. A dialect that meets one without its hook throws.

  The hooks are `propAttribute`, `componentEvent`, `fills`, `slotOutlet`, `modelAttribute`,
  `modelBinding` and `dynamic`. `fills` gives the component's content from its fills, with a scoped
  fill's parameter as written and a forwarded slot's presence as the rules spell it
  (`RewriteRules.slot`).

  `slotOutlet` gives its props key by key when they're an object literal. `modelAttribute` is a
  control's `v-model`. `modelBinding` is a component's `v-model:<name>`.

  `dynamic` is `<component is>`, as an `element` or a `component` piece the printer writes. The
  optional `componentTag` hook, and `MarkupOptions.componentTag` before it, let a dialect or a
  target write a component under a name it picks.

  A dialect may return a `component` piece (Vue's `v-for` and `v-if` on the component itself) and
  a `tag` piece (`<slot name="title">`, `<template #title>`). A `tag` piece is self-closing without
  content.

  Vue's and Angular's compilers parse a static `style` again. Vue's dialect binds a declaration its
  parser would misread (a `;` in a string). Angular's refuses one, and the analyzer rejects it
  (UF3022).

  Text is written so its compiler builds exactly the IR's DOM. Delimiters are escaped. Whitespace
  the compiler would collapse or drop is written as something it keeps.

  `TextPosition` says where the text sits: its element, its container, its neighbors. Text at the
  root's edges is protected from the whitespace a target puts around the markup.

  Line breaks only go where the whitespace they create can't reach the DOM. That's between elements
  and blocks and at content edges where the compiler drops it, and inside a tag or after a block's
  closing where it doesn't (Svelte). Text and interpolations hug their neighbors. A `<title>`'s
  content stays on its tag's line, since Astro keeps its whitespace.

  An attribute whose code spans lines puts its tag's attributes one per line. Its continuation
  lines move to the attribute's column, with a handler's body one level in and its closing brace
  at the attribute. A line inside a string or template literal never moves. Childless SVG elements
  are self-closing.

  Beside the dialects, the entry exports what targets build on: `operand`, `test`, `negate`,
  `conjoin`, `member`, `angularCode`, `vueAttributeCode`, `staticClassValue`, `vueClassValue`,
  `codeTokens` and `mapCode`. It also exports the binding forms ADR-0065 lowers: `bindingForms`,
  `mergesWholeStyle` and `spreadStyleExpression`.

  `writeBacks` returns the `v-model`s whose state the component's own code can write again before
  the next render: from its setup, a component's event, another `v-model:<name>` or a DOM listener.
  A DOM listener whose event starts a new action, like a Reset button's `click`, doesn't count. A
  target that never compares with the control shows these models again itself (ADR-0153).

  The targets' `markup-semantics` tests render the shared cases of `test/markup-cases.ts` through
  each framework and its L5 linters. Each target's `composable` test compiles the composable and
  module cases through `test/composable-cases.ts`. That file reads each case from
  `tests/integration/cases/` (ADR-0069).

- **Formatting:** `formatOutput` runs oxfmt (pinned) over code files (TS, TSX, JS), with
  embedded-language formatting off and objects laid out by width alone. In a markup file it
  formats only the TypeScript blocks, each separately as TypeScript (ADR-0041). Those are a `.vue`
  file's `<script lang="ts">` blocks, a `.svelte` file's (indented two spaces, except a literal's
  own lines) and an `.astro` file's frontmatter.

  The markup (Vue, Svelte, Astro, HTML and Angular's inline template) keeps the printer's
  whitespace-safe layout (ADR-0026). Formatting is idempotent and never throws: a block that
  doesn't parse comes back as an error.

- **Source maps** (`anchorOutput`, `remapFormatted`, `identityMapped`, `composeJoinedMap`,
  ADR-0074): `OutputFile` has an optional `map` (`SourceMapV3`), with `sources` relative to the
  file, `sourcesContent` and `names`. No printer keeps a position, so
  `anchorOutput(file, module, source)` finds the source in the output afterwards.

  It splits each IR `Code` at its references into literal runs, one per source line, since printers
  re-indent code. It finds them longest first, whole tokens only and never overlapping, with
  identical runs in source order and one `Code`'s runs in their order. A line the output doesn't
  hold is tried again between its braces, since a target may unwrap a block. That retry skips a
  lone word or a piece too short to tell apart.

  A run of punctuation alone would match anywhere, so it stays unmapped. So does a `Code` made only
  of references. A run beside a reference matches only next to a spelling that holds its name. A
  short run nothing checks needs the output to hold as many places as the source holds runs of it.

  A piece of a line takes the same check. Beside a `${…}`, it looks across the brace and reads the
  name in any case.

  A segment marks each token of a run, and a named one the start of a reference beside a run. Pass a
  module holding only the component the file is written for, or another's identical text can take
  its place. A `.css` sheet's map has no segments.

  `remapFormatted(before, after, map)` carries a map through `formatOutput` by a diff over the
  non-whitespace characters, per script block or frontmatter in a markup file. A segment survives
  where its token is unchanged. That means a string's rewritten quotes lose theirs and its text
  keeps its own. It returns `{ map }`, or `{ diagnostic }` with UF9002.

  That diagnostic comes where fewer than 95% of the file's words match, not counting a number or a
  `/` with the lowercase letters after it. It also comes where a code block has no end, their
  number changed or the markup around them did. oxfmt rewrites punctuation and numbers by itself,
  and a word only in text like `title="don&apos;t"`. That means a target or a plugin printing that
  can reach it.

  A diff whose trace would pass 256 MB stops there and returns the warning UF9003 instead of a map.
  It stops since the trace grows with the square of the edits, and a table of numbers oxfmt
  rewrites reaches gigabytes.

  `identityMapped` maps a file copied unchanged onto itself. `composeJoinedMap(joined, files)`
  gives the map of files joined into one module, from the join's map to the files and each file's
  own. The text of a file with no map stays unmapped.

- **Exports, imports and names:** `exportDeclaration` keeps the source's export shape, for a
  function, a class or an expression (`export const Card = component$(…)`). `exportsOf` exports a
  component the module doesn't export by its name, a sibling file its siblings import (ADR-0053).
  `childImports` lists the components a component renders. Each comes with the specifier of its
  output file in the target's naming (`./Field.vue`, `../shared/field`), its export kind and
  whether it renders itself.

  `passThroughImports` lists the imports a component's output keeps as written (a styling
  engine's, ADR-0064). `addPassThroughImports` adds them to an `ImportSet`. It prints them after
  its sorted imports, in the IR's order. `componentTypes` and `typeDeclarationCode` copy the type
  declarations a component's props reach, exported as the source does.

  `addTypeImports` adds the names from the module's `import type` declarations that a component's
  printed output reads (`liveTypeNames`). It imports them by the source's own names, from
  `typeSpecifier`. For a `.ts` module or a package, that's its specifier as written. For a
  `.uf.tsx` module, it's the one from the output of its main component, which the module's import
  records with its API, a type-only one included (`./TextField.vue` for `./text-field.uf.tsx`).

  Its options say what counts as printed (`live`, client code by default, the server's alone for
  Astro). They also set the local name an import takes (`local`, the source's by default: Astro
  renames an imported `Props`).

  `typeExportsCode` writes the module's type exports in the output of its main component. Those are
  an exported type no component reaches, a re-export, and a re-export of an exported type only
  another component's output declares. Each comes with its span, so a target places it in source
  order (ADR-0067, ADR-0068). A prop another file declares (`declaredBy`) is written in that
  file's names, so neither these nor `liveTypes` and the kinds look its type up in the component's
  own module.

  `ImportSet` sorts imports and renames one that clashes with a name in its `NameScope`. A target
  reserves the source's names in that scope (`sourceNames`). Those are the component, its types,
  bindings, every variable its expressions and setup code read or declare (`codeNames`), its
  functions' parameters, and the types its setup's annotations name (`typeNames`).

  The target claims its own names (`props`, `cx`, `Show`, `setCount`) from the same scope, so
  nothing it adds captures or shadows the author's code (ADR-0035). `kebabCase`, `pascalCase`.

- **The HTML, SVG and CSS vocabulary** (`VOID_ELEMENTS`, `BINDABLE_BOOLEAN_ATTRIBUTES`,
  `NUMBER_TYPED_ATTRIBUTES`, `SVG_ELEMENTS`, `UNITLESS_PROPERTIES`, …) is re-exported from
  `@unframework.dev/ir`, so targets share one copy through the kit.
- **The mount adapter** (`MountAdapter`, in the toolchain contract's types): a target's
  `…/toolchain/client` mounts a compiled component in the browser. It returns a
  `MountedComponent` with `settle()`, `rerender(props)` and `unmount()`, and the console messages
  a render outside the page logged (`RenderReport`). Astro renders on the server, at mount and at
  each rerender.

  `rerender` renders the component again as a parent would, replacing its props whole. A prop the
  new props lack takes its default. Angular's inputs can't be unset, so Angular sets it to
  `undefined`, and the emitted input's transform turns that into the default. Like the mount, it
  resolves once the framework has settled (ADR-0043).

- **The hydrate adapter** (`HydrateAdapter`, L12, ADR-0095): a target that hydrates ships
  `…/toolchain/hydrate`, and its `…/toolchain/server` also exports `renderForHydration`, the
  server HTML with every marker and script its client needs. The adapter puts that HTML in the
  container and hydrates it, and returns a `HydratedComponent`: a mounted component whose
  `takeMismatches()` gives the mismatches its framework reported. Its toolchain's `vite` takes a
  third mode, `hydrate`, for a framework whose client compile differs when it hydrates
  (Solid's). A target without one declares its `hydration` cell unsupported.
- **`@unframework.dev/codegen/toolchain-browser`**: what a target's browser adapter and the
  testing package share at run time, with no imports, so it loads in a page:
  `assertSerialisableProps`, which rejects a prop that would not cross to a server render as JSON.
- **`@unframework.dev/codegen/toolchain-node`** (Node only, never imported by the main entry): what
  the targets' toolchains share, since targets can't import each other. `resolveInstalled` and
  `resolveToolBin` find tools in a toolchain directory without NODE_PATH. `runChecker` runs a
  checker over a temporary tsconfig that extends the toolchain's, with `diagnosticsByFile` and
  `checkerFailed` to read its output. `typecheckWithTsgo` is L4 on TypeScript 7: for the TSX
  targets as it is, and for Svelte and Astro through a content mapper (ADR-0173). Its options name
  the package that holds TypeScript 7, let the tsconfig's mappers run (`runExternalCode`) and set
  their environment. `unresolvedImports` returns the imports that TypeScript can't resolve to a
  file, which an ambient `declare module "*.svelte"` hides from the type check.

  For L5 (ADR-0042), `lintWithOxlint` runs oxlint with the toolchain directory's
  `output.oxlintrc.json` (the shared baseline, and the JSX targets' framework rules).
  `lintWithEslint` runs ESLint's API with its `eslint.config.js` (the template languages, and
  Qwik's type-aware rules). With `tsconfig`, the files are typed through a temporary tsconfig that
  extends it and lists them, as `runChecker` does. `mergeLintResults` joins the two.

  Both reject a linter that can't start or load its configuration or plugins, skips a file, or
  prints output they can't read. They return every message by file in a stable order.

  `compileScriptModules` is L3 for the plain `.ts` modules of a template target's output tree, a
  shared module (ADR-0070) or a composable's (ADR-0069). No framework compiler reads those. It
  uses Vite's `transformWithOxc`, as each dev server loads them. `transformScriptModule` also
  returns one module's JavaScript, and Svelte compiles that next.
