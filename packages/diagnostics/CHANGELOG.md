# @unframework.dev/diagnostics

## 0.9.1

### Patch Changes

- e8e4411: Say in UF7012's description what makes an example's `@controls` tag malformed, and when a prop it names can't start its control. Before, the description covered `@category`, `@title`, `@order`, `@layout` and `@requires` only, so `unframework explain UF7012` said nothing about the new tag.

## 0.9.0

### Minor Changes

- 154d3d0: Link every diagnostic to its own page, for you and for your agent. Before, a printed diagnostic ended with one link, `see: https://unframework.dev/diagnostics/<code>`, which opened a long page that holds every code. Now that link opens a page about the one code, which says what the compiler found, how to repair the code and which command confirms the repair. `unframework check`, `unframework build` and the bundler plugin print a second link under it, `agent guide: https://unframework.dev/diagnostics/<code>.md`, which opens the same page as markdown, and `unframework check --format json` carries it as `guide`. `@unframework.dev/diagnostics` exports `guideUrl(code)`, `JsonDiagnostic` has a `guide` field, and `formatDiagnostic` leaves out both links with `docs: false`. The `AGENTS.md` that `unframework init` writes tells an agent to read the guide before it edits the source.

## 0.8.0

### Minor Changes

- 9b01bce: Accept `popover`, `popovertarget` and `popovertargetaction` in a template, static or bound, on an element or on a component that passes them to its root. Each one was UF1002 on every target, since Vue's element types don't declare them, so a component could only set them from script once mounted. Now the server's markup holds them, and a button opens its popover before any script loads. `jsx-runtime` types them: `popover` takes `"auto"` or `"manual"` on every HTML element, and `popovertarget` and `popovertargetaction` go on a `<button>` or an `<input>`. They leave `UNDECLARED_ATTRIBUTES`. The Vue target writes them as an object, `v-bind="{ popover: 'auto' }"`, so its output type-checks with Vue's types as published. A Vue template of your own that writes `popovertarget` on a compiled component still fails vue-tsc under `strictTemplates`, until Vue declares it.

## 0.7.2

### Patch Changes

- c143ad2: Support `provide` and `inject` on Astro. A provider wraps its markup in a shared component, `ContextScope`, which renders it inside a scope of Node's `AsyncLocalStorage`, and `inject` reads the scope it renders in, so a child in a provider's slot reads what the provider gives. The `context` and `reactive-context` cells are emulated, and their UF4001 warnings are gone. The server runtime needs `AsyncLocalStorage` from `node:async_hooks`: Cloudflare Workers have it by default from compatibility date 2026-08-04, and with the `nodejs_compat` flag before it. UF2032's and UF2033's descriptions now name Astro beside Qwik.

## 0.7.1

### Patch Changes

- c956682: An example can declare the capabilities a state of it needs, with `@requires interactivity` in its doc comment (ADR-0137). `unframework visual` then skips it on a target whose cell for one of them is unsupported, like Astro for a checkbox that starts mixed, and compares it on the others. The cell's status is `skipped`, with the outcome `requires-capability` and the target's reason, in `report.json`, on the report page and on the CLI's line. Only a declared capability is excused, and a malformed `@requires` is UF7012 and excuses nothing.
- 5daf38c: Bind `v-model` on an `<input>` whose bound `type` is typed as a union of text types, like `<input type={type} v-model={value.value} />` with `type: "password" | "text"`. Every target binds the value as text, so switching the type keeps the element, its value and the focus. A bound `type` that may be a checkbox, a radio, a number or any string stays UF3042, whose message now names the type that fails. A `value` beside a bound text-like `type` gets UF1002's advice to bind it with `v-model`.

## 0.7.0

### Minor Changes

- 650f63a: Spread the props' rest on one child component (ADR-0136). A component with `defineOptions({ inheritAttrs: false })` can write `<Control {...rest} />`, and a consumer's attributes, listeners and ref land on the child's fallthrough element, while its `class` and `style` stay on the root. The rest may also sit in a slot's fill the child renders once at most, for an element or a component.

## 0.6.1

### Patch Changes

- e44f1d7: Diagnostic titles and descriptions use American spelling, as `unframework explain` and SARIF output show them, like "analyzed" for "analysed" in UF1002. The codes, names and severities are unchanged.
- e44f1d7: Reword the diagnostic descriptions that `unframework explain` and SARIF output show in shorter, plainer sentences, with the same rules and fixes. The codes, names, severities and titles are unchanged.

## 0.6.0

### Minor Changes

- 6bf7b6f: Pass a prop, a model or an event a root component declares on to that declaration, on every target. `<Primary tone="loud" v-model:value={state.value} onClick={(count) => …} />`, where `Primary`'s root is `Base` and `Base` declares all three, used to be UF1002. Now each reaches `Base`'s own declaration with `Base`'s types, through a chain of root components too.

  A prop or an event `Primary` sets on `Base` itself passes on as well: the consumer's prop wins, `undefined` included, and both listeners run, `Primary`'s own first. A model `Primary` binds on `Base` itself, and every name of a root component with type parameters, stay UF1002, each with a message that says why.

  The analyser adds what passes on to the component's API, after its own props, models and events, and records it in `ComponentApi.forwards` and `UfComponent.forwards`, which ADR-0130 describes. `ComponentApi.rootDeclarations` now holds only what stays UF1002, each `ApiRootDeclaration` with `through` and `reason`, and `ApiMember` takes a model's `default`. Codegen exports `requiredSetOn`.

  React, Solid and Qwik type and spread the names as before, and merge what the component sets itself. Svelte and Astro type the rest with `ComponentProps<typeof Base>`, and Svelte binds a model it passes on as `$bindable`. Angular declares an input, a model and an output for each name, typed through the root component's class. Vue passes them on natively, and its output doesn't change.

  In an author's editor, a component now takes any name beside the ones it types, through `UndeclaredAttributes`, which `@uxfront/unframework/jsx-runtime` exports: TypeScript can't see a component's root, so a passed-on prop would otherwise be a false error. A name nothing takes, like a misspelt prop, is no longer a type error there, and the compiler still reports it (UF3035, with "Did you mean…?").

  On Angular, a component that passes on a prop a component further down sets itself declares a reserved record input, `ufPassed`, which carries whether a consumer passed the prop at all. A hand-written Angular consumer never binds it, and `ufPassed` is now a reserved name on every Angular component (UF2003), as `ufAttributes` is.

- 1d67ac9: Accept `closedby` on a `<dialog>`, and a bound `playsinline`, now that the authoring types and the Vue target follow Vue 3.5.46.

  Vue 3.5.46's element types declare `closedby` on `<dialog>`, so the vendored authoring types do too, and a static or bound `closedby` compiles on every target instead of reporting UF1002. Its values are `"any"`, `"closerequest"` and `"none"`, and a number bound to it is UF3018. Qwik's types don't declare it yet, so the Qwik target writes it as an object spread, `<dialog open {...{ closedby: closedBy }}>`, as it does for `<input list>`.

  Vue 3.5.46 also renders `:playsinline="false"` as no attribute, as Svelte does, so `playsinline` joins `BINDABLE_BOOLEAN_ATTRIBUTES` and a bound `playsinline` compiles on every target instead of reporting UF1002. `hidden`, `itemscope` and the `shadowroot*` attributes stay unbindable.

  ADR-0132 records both. UF1002's description no longer names `closedby`.

### Patch Changes

- 666284a: Update the compiler's toolchain: `vite` 8.3.8, `rolldown` 1.3.3, `unplugin` 3.7.0, `astro` 7.4.13, `oxc-parser`, `oxc-codegen` and `@oxc-project/types` 0.160.0, and `@typescript-eslint/scope-manager` 8.74.0. `@unframework.dev/codegen` takes the oxc packages and the `vite` peer, `@unframework.dev/parser` and `@unframework.dev/type-oracle` take `oxc-parser`, `@unframework.dev/analyzer` takes the scope manager, `@unframework.dev/unplugin` takes `unplugin` and the `vite` and `astro` peers, and `@unframework.dev/visual` takes the `vite` peer. The compiled output doesn't change.

  Since oxc 0.155, oxc's JSX decodes a surrogate reference as Babel and esbuild do, so the analyser now reads them the same way (ADR-0127). A surrogate pair written as two references, like `&#xD83D;&#xDE00;`, reads as 😀 with no diagnostic. A lone one, like `&#xD83D;`, is UF3010, as a raw lone surrogate already was, instead of UF3009.

## 0.5.0

### Minor Changes

- bde7690: Add `isDev`, for code that runs only in a development build. Import it from `@uxfront/unframework` and write `if (isDev) { … }` at the top of the setup or in client code, to warn a component's author without shipping the warning: `if (isDev) { if (!label) console.warn("IconButton has no accessible name."); }`. Each target writes its framework's own check, which a production build drops: `process.env.NODE_ENV !== "production"` on React, Vue and Svelte, `isDev` from `solid-js/web`, `@solidjs/web` or `@qwik.dev/core/build` on Solid, Solid 2 and Qwik, `ngDevMode` on Angular and `import.meta.env.DEV` on Astro. Any other read of `isDev` is the new error UF2040. A React, Vue or Svelte server reads `process.env.NODE_ENV` as it runs, so start a production server with `NODE_ENV=production`.

  `ToolchainContext` takes an optional `mode`, `"production"` or `"development"`, which Qwik's `frameworkEmit` reads.

- 03b6dab: Name the shared helpers in two messages. Angular's `child-root-scope` reason, which UF4003 prints, now says each root node binds the shared `ScopeAttributes` directive (`[ufScope]`), where it said "an inline attribute directive". UF4001's description now says a target emulates a feature "with a helper", since most helpers live in the tree's `_unframework/` directory rather than inline.
- bde7690: Pass a consumer's attributes, listeners and ref through to a component whose root is a `<component is>` over tags, on whichever tag renders. An attribute that every tag takes, like `id`, `title`, `aria-*` or `data-*`, and a DOM listener now land on the element that renders, where they used to be UF1002: `<Button href="#docs" id="docs" aria-describedby="hint" onClick={track} />`. An attribute that only some tags take is still UF1002, as `disabled` is on `<component is={href ? "a" : "button"}>`, since `<a>` doesn't take it: declare it as a prop and set it on the `<component is>`. A `ref` on such a component holds the element that renders, typed as the union of the tags' elements: `useTemplateRef<HTMLAnchorElement | HTMLButtonElement>()`.

  `ComponentApi` has a new field, `refTags`, the tags a ref may hold. Each target writes the rest its own way, which ADR-0122 records.

  On Angular, an element with a static attribute holding `{{` is printed where Angular binds nothing, so a child whose root is one takes nothing that falls through. A parent that passes it an attribute, a listener, `class` or `style` now gets UF1002 on Angular, where the Angular output used to drop it.

- bde7690: Pass a consumer's attributes, listeners and ref through to a component's root on every target. An attribute or a DOM listener a component doesn't declare now lands on its root element, or passes on to its root component, where it used to be UF3035 or UF3036: `<SaveButton id="save" aria-describedby="hint" type="submit" onFocus={track} />`. The consumer's value wins over the root's own, and `class` and `style` merge as before. A `ref` on a component that doesn't call `defineExpose` holds its root element, typed as that element: `useTemplateRef<HTMLButtonElement>()`. To put what a consumer passes on another element, set `defineOptions({ inheritAttrs: false })` and spread the props' rest on it, `function Field({ label, ...rest }: FieldProps)` with `<input {...rest} />`.

  Each target writes it its own way, which ADR-0118 records. Two changes to what the outputs declare:

  - React's `<Name>Attributes` is now a type alias of the root element's props, without the component's own.
  - Angular reserves `ufAttributes`, `ufListeners` and `ufElement` as prop names (UF2003), since a component that takes fallthrough declares them. A hand-written Angular consumer passes an attribute in `[ufAttributes]`, since one written on the host stays on the host.

- 487bad7: Helpers live in shared modules (ADR-0121). A target puts each helper it emits for a missing primitive through `EmitContext.helper` into one module per helper, `_unframework/<file>` at the root of the output tree, which every output imports. React shares its helpers this way, so a tree holds each once. `compile()` now returns the helper modules beside the components, lists their paths in `CompileResult.helpers`, and takes a `helperRoot` option. A caller that writes only the component files must write the helper modules too. The CLI writes each once per tree, `--package` carries them, and the unplugin loads each from one virtual id per graph, with a `helperRoot` option. UF1104 also covers a shared module that would take a helper module's place.

## 0.4.0

### Minor Changes

- 348db69: Let a `<component is>` over tags be a component's root that a parent styles. A parent's `class` and `style` now merge into whichever tag renders, as into a one-element root, and so does a styled parent's scope attribute. An attribute that only some of the tags take, like `href` on `is={href ? "a" : "button"}`, is accepted and renders only on those tags, where it used to be UF3006. So one component can render a link or a button with one styled root.

  `ComponentApi.root` has a new value, `"dynamic"`, with the tags in `ComponentApi.rootTags`. `ComponentApi.rootUnlisted` marks a `<component is>` root whose tags the API can't read, and `DynamicNode.only` lists the attributes only some tags take. Code that switches on every value of `ComponentApi.root` must handle `"dynamic"`. React also compiles a listener on a `<component is>` over tags, which failed to emit before.

## 0.3.1

### Patch Changes

- 90d0393: Centre examples in the preview, and add an `@layout` tag. `unframework preview` and `preview build` now centre every example and component in its frame, with `1rem` of padding, so a small component no longer sits in a corner. This moves every existing example.

  `@layout` in an example's doc comment changes how it sits, the way `display: flex` would: `row` or `column`, `justify-*`, `align-*`, `wrap` and a gap, like `@layout column align-start gap`. The gap comes from a scale, `gap-xs`, `gap-sm`, `gap`, `gap-lg` and `gap-xl` (`0.25rem` to `2rem`), or as a length like `gap-12px`.

  `@layout none` gives the old full-width block back, without padding. `Example` gains `layout`, and a malformed value is UF7012, whose description now covers it. `unframework visual` doesn't read the tag, so captures and baselines stay the same.

## 0.3.0

### Minor Changes

- de1d9d0: Add async setup: a component may be `async` and declare what it waits for as `const user = await loadUser(id)` at the top of its setup. The server renders what it loaded, a client mount renders once the setup resolves, and a hydrated page keeps the server's HTML while the setup runs again. Async components compile to all seven targets, and the JSX types accept one as a tag.

  An `await` that isn't the whole value of a top-level `const` is UF2038, and an `await` after another setup item, or one that reads more than props, module values and earlier awaits, is UF2039. An async component as a `<component is>` candidate is UF1002 for now.

  Two hosts do one thing each: a hand-written Vue parent wraps an async component in `<Suspense>`, and a Svelte app sets `compilerOptions.experimental.async` for the files that await. On Svelte, a `provide` that reads an awaited value is UF1002.

  `@unframework.dev/target-svelte`'s mount and hydrate adapters now make a prop's state without writing it, so a component mounted after an async one, in Svelte's async mode, no longer fails with `state_unsafe_mutation`.

  `@unframework.dev/testing`'s hydrate projects now give the focus back to the hydrated view after the client render they compare it with, so a component that focuses as it mounts keeps the focus.

- de1d9d0: Check a directive's value against its type under the tsgo type oracle. TypeScript doesn't type a dashed JSX attribute, so `v-focus-trap={1}` type-checks where `vFocusTrap` takes `boolean`. With `typeOracle: "tsgo"`, the compiler now types each value where it is written, narrowed by its branch, and reports one of another type as UF6007, `directive-value-type`.

  The value takes the directive's type as its context, as in an assignment, so a template literal or a generic call is typed as the directive needs. The default syntactic oracle checks no value.

  `TypeOracle` gains an optional `checkDirectiveValues` query, which the tsgo adapter answers in one call per module from the source the caller compiles. `createTsgoOracle` takes two new options: `include`, the files its checker's project holds, and `readFile`, how its syntactic layer reads a file.

- de1d9d0: Add directives, which package a behaviour an element takes, like a focus trap or a click outside. Declare one once with `defineDirective<T>({ mounted, updated, unmounted })` and apply it as `v-name={value}`. Its hooks run in the browser only, with a descendant's before its ancestor's, and `updated` runs only after a render that changes the value. Directives compile to all seven targets, and Astro renders the element without them.

  `.uf.ts` modules may now export directives beside their composables, and each compiles to one module per target. A directive outside the canonical form is UF2037, `v-name` with no directive of that name is UF3055, and a directive on a component or with a value built in place is UF3056.

- de1d9d0: Add `innerHTML={markup}` on an HTML element, which sets its content to a string of markup on all seven targets, where it was UF1002. Every use warns that the markup isn't escaped (UF3051, `raw-html`), and children beside it, a void element or a text-only element is UF3052 (`raw-html-content`). Angular passes the markup through an inline `TrustedHtmlPipe`, so its sanitiser doesn't drop attributes the other targets keep.
- de1d9d0: Add `<Teleport to>`, which mounts one element at the end of another part of the page once the component has mounted, like a dialog or a toast. It compiles to all seven targets, and Astro renders nothing for it. The server renders none of it, and it unmounts with its component. A bound or empty `to` is UF3053, and content other than one element is UF3054.

  React packages now peer on `react-dom`, whose `createPortal` a `<Teleport>` needs.

  `@unframework.dev/testing` now captures what a view appends to `<body>`: the DOM, ARIA, geometry, screenshot and axe checks cover it after the view's container, and the view's queries reach what it holds. A test that leaves an element in `<body>` once its views are unmounted now fails, naming the element.

- de1d9d0: Add `<Transition name appear>`, which runs Vue's enter and leave classes on an element as a condition shows or hides it, so a stylesheet animates it. Its child is one element, or one conditional of elements, and a leaving element stays in its place until its transition ends. Transitions compile to all seven targets, the server renders the settled child, and Astro renders the settled child only.

  A child that isn't one element or one conditional of elements is UF3057, and a bound or empty `name` or a bound `appear` is UF3058.

  `@unframework.dev/testing` now waits, as it settles a page before each capture, until no transition or animation runs, for at most 2 seconds. One still running then fails the test.

  On Svelte and Solid, a directive with only an `unmounted` hook no longer imports `untrack` or reads its value, which their linters reported.

## 0.2.0

### Minor Changes

- 58736dd: Add example metadata. A doc comment on an example's default export now gives `unframework preview` its description, and `@category`, `@title` and `@order` set where the preview lists it, under what name and in what order. Without a comment, an example takes its category from its directory and its title from its file name, so `src/components/button/examples/ButtonColors` is `Colors` in `Button`. `Example` gains `category`, `title`, `description` and `order`, `Preview` gains `diagnostics`, and a malformed tag is the new warning UF7012, which the preview prints and then ignores. `unframework visual` doesn't read the comment, so ids, baselines and reports stay the same. Code that builds an `Example` by hand must now set `category` and `title`.

## 0.1.1

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.
