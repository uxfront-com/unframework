# @unframework.dev/codegen

## 0.11.1

### Patch Changes

- Updated dependencies [e8e4411]
  - @unframework.dev/diagnostics@0.9.1

## 0.11.0

### Minor Changes

- 4d65fac: Load a styling engine's stylesheet once in `unframework preview build`, for all of a project's Astro renders. Before, the build loaded the sheet again for every example and component that imports it, so an engine like Styleframe built its whole CSS hundreds of times in a large project. Now a render uses the sheet that's already loaded, and the engine builds it again only when its plugin invalidates it. The dev preview and the tests still load the sheet on each render, so they see your edits. `ToolchainContext`, which `@unframework.dev/codegen` exports, takes an optional `immutable`, `false` by default, that says a project's files don't change while its toolchain runs.

## 0.10.0

### Minor Changes

- 3a33bab: Type-check Svelte and Astro output with TypeScript 7.1. The `typecheck` of `@unframework.dev/target-svelte/toolchain` ran `svelte-check`, and the one of `@unframework.dev/target-astro/toolchain` ran `astro check`, both on TypeScript 6. Both now run TypeScript's own `tsc` through the framework's content mapper, which gives the answer sooner. Svelte's check now also covers files under `node_modules`, and Astro's reports an error in a file that a component imports. In `@unframework.dev/codegen/toolchain-node`, `typecheckWithTsgo` takes options for a content mapper and rejects a relative path, and `unresolvedImports` is new. The compiler, the command line and the output are unchanged. **Breaking:** if you call either `typecheck`, install `@typescript/native` as `npm:typescript@7.1.2` in the toolchain directory, with `@sveltejs/ts-content-mapper` 0.2.2 or `@astrojs/ts-content-mapper` 0.2.1, and name that mapper under `contentMappers` in its `tsconfig.json`.

### Patch Changes

- Updated dependencies [154d3d0]
  - @unframework.dev/diagnostics@0.9.0

## 0.9.1

### Patch Changes

- 2e00a20: Start a slider at its model when its `min`, `max` or `step` is bound. An `<input type="range">` with a `max` of 200 and a `v-model` of 150 showed 100 on Angular, on Solid 2 when the `max` came after the `v-model`, and on Solid and Qwik when the slider was also its component's root. The browser had fitted the value to its default bounds before the real ones arrived. Now the value is written after the bounds, so Solid, Solid 2 and Qwik may print a slider's `v-model` after them, and Angular binds the `NumberText` directive on every slider. `JsxDialect` in `@unframework.dev/codegen` gets an optional `writesInOrder`, which asks for that order.

## 0.9.0

### Minor Changes

- 1805eb9: Let context reach content passed through a wrapper on Angular. A component that renders a provider and passes its own slot into it, like `<Provider>{{ default: () => slots.default?.() }}</Provider>`, gave the content its consumer passed the `inject` fallback on Angular, with no warning, while the other six targets read the provider's value. Now that content reads the provider the wrapper renders, in the browser and in the server's markup, through a forward, an element around the slot, a named slot and a wrapper of a wrapper, and the nearest provider wins. Every consumer template on Angular now renders with its outlet's injector, `[ngTemplateOutletInjector]="'outlet'"`. The IR adds `ComponentApi.provides`, set where a component calls `provide`, and `wrapped` on `ApiSlot` and `SlotDeclaration`, set on a slot a component renders inside a fill of such a child. The other six targets' output doesn't change. **Breaking:** on Angular, the default slot of a component that renders it inside a provider is now a template, so a hand-written Angular consumer passes `<ng-template uf<Component>Default>` around its content in place of plain children, which now render nothing.

### Patch Changes

- 616ecda: Show a control's model again on Angular and Qwik when other code writes it back to the value it had: a watcher, a listener on an element around the control, a component's consumer, or the own listener of a checkbox, a radio or a `<select>`. The control kept what the person entered, and the model said something else. Now it shows the model, as on Vue, and so does a component's `v-model:name`. Text that nothing writes back stays as typed. Only a component whose own code can write the model back gets new code. Angular's output gets `_unframework/injectShowModel.ts`, in place of `showModelText.ts`, and `injectShowChildModel.ts`. Qwik's gets `_unframework/showModel.ts` and `passModel.ts`. `@unframework.dev/codegen` exports `writeBacks`, which finds those models, and its type `AnyModelAttribute`.
- Updated dependencies [1805eb9]
  - @unframework.dev/ir@0.10.0

## 0.8.0

### Minor Changes

- 9b01bce: Accept `popover`, `popovertarget` and `popovertargetaction` in a template, static or bound, on an element or on a component that passes them to its root. Each one was UF1002 on every target, since Vue's element types don't declare them, so a component could only set them from script once mounted. Now the server's markup holds them, and a button opens its popover before any script loads. `jsx-runtime` types them: `popover` takes `"auto"` or `"manual"` on every HTML element, and `popovertarget` and `popovertargetaction` go on a `<button>` or an `<input>`. They leave `UNDECLARED_ATTRIBUTES`. The Vue target writes them as an object, `v-bind="{ popover: 'auto' }"`, so its output type-checks with Vue's types as published. A Vue template of your own that writes `popovertarget` on a compiled component still fails vue-tsc under `strictTemplates`, until Vue declares it.

### Patch Changes

- Updated dependencies [9b01bce]
  - @unframework.dev/ir@0.9.0
  - @unframework.dev/diagnostics@0.8.0

## 0.7.0

### Minor Changes

- c5bfa1a: Import a child component from a package in place of its output files. The config's new `imports` field maps a glob of `.uf.tsx` files, relative to `srcDir`, to a package specifier, in which `{target}` becomes the target's id, like `{ "headless/*.uf.tsx": "@inkline/{target}" }`. Every target imports the child's components, keys and types from the package by their own names, a default import included, and Angular imports the child's slot directives from it too. The compiler still reads the child's API from its source, and the build leaves the mapped modules' outputs out of the tree and the barrel. `unframework build --config <file>` loads another config file, so one project can build both outputs. `compile()` takes the mapping as `childPackage`, and `ModuleImport` has a new `package` field.
- 316e9d3: Support testing and forwarding the default slot on Angular and Qwik, so `slots.default ? … : null` compiles and behaves the same on all seven targets. A default slot a component tests or forwards is now `tested` in the IR, and it's a template on Angular, `<ng-template uf<Component>Default>` read as `this.defaultTemplate()`, and the render prop `default$` on Qwik. Hand-written Angular and Qwik consumers of such a component pass the slot that way, since children passed as they are render nothing. The `default-slot-presence` cells are native, and their UF4001 errors are gone. Whether the default slot is filled is now read from what the consumer wrote: no children, only whitespace, `{null}`, `{undefined}`, `<></>` or a `default` member that returns one of these leaves it empty, and anything else fills it. Two compiled outputs change with that rule. On React, Solid and Solid2, a fill that renders nothing at run time, like a conditional, another slot's outlet or, on Solid and Solid2, a child component that renders nothing or an empty list, passed to a component that tests its default slot, now shows the filled branch. On Vue, React, Svelte, Solid and Solid2, `<X> </X>` no longer passes `" "` to any child. Astro now forwards the default slot into a child's named slot. `@unframework.dev/codegen` adds the `filledChildren` hook to `JsxDialect` and exports `jsxChildrenArray`.

### Patch Changes

- Updated dependencies [c143ad2]
- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/diagnostics@0.7.2
  - @unframework.dev/ir@0.8.0

## 0.6.1

### Patch Changes

- Updated dependencies [c956682]
- Updated dependencies [c729446]
- Updated dependencies [a241d54]
- Updated dependencies [5daf38c]
  - @unframework.dev/diagnostics@0.7.1
  - @unframework.dev/ir@0.7.0

## 0.6.0

### Minor Changes

- 650f63a: Spread the props' rest on one child component (ADR-0136). A component with `defineOptions({ inheritAttrs: false })` can write `<Control {...rest} />`, and a consumer's attributes, listeners and ref land on the child's fallthrough element, while its `class` and `style` stay on the root. The rest may also sit in a slot's fill the child renders once at most, for an element or a component.

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/diagnostics@0.7.0

## 0.5.1

### Patch Changes

- Updated dependencies [e44f1d7]
- Updated dependencies [e44f1d7]
  - @unframework.dev/diagnostics@0.6.1

## 0.5.0

### Minor Changes

- 5b03f5d: Render a default slot on Angular in each place where a component renders it more than once at a time: in each row of a list, in two places at once like a header and a footer, in both branches of a `<Transition>` while one leaves, or in a fill its child renders per row. Angular used to render the parent's content in one of those places only, and the others rendered the slot empty.

  The analyser now marks such a slot `repeated`, on `SlotDeclaration` and on `ApiSlot`, so a parent in another file reads it too. On Angular, a `repeated` default slot is a directive the component's file exports, `<Component>Default` with the selector `ng-template[uf<Component>Default]`, as a scoped default slot is, and each place renders the template the parent passes.

  `PrintedFill` and `PrintedSlotOutlet` take a `template` flag, which the Angular dialect reads. ADR-0126 records it. The other six targets' outputs don't change.

  **Breaking:** a hand-written Angular consumer of a component whose default slot is `repeated` now passes its content in `<ng-template uf<Component>Default>`, and imports the directive, since children passed as they are render nothing. A component that renders its default slot one place at a time keeps `<ng-content>`.

- 4d4b2c9: Render a default slot on Qwik in each place where a component renders it: in each row of a list, in two places at once like a header and a footer, in both branches of a `<Transition>` while one leaves, and inside a fill its child renders. Qwik's `<Slot />` projects a parent's content once, so it used to show the fill in one of those places only, and inside a child's fill it showed the child's content instead.

  The analyser now marks a slot the component renders inside a named or scoped fill of a child `inFill`, on `SlotDeclaration` and on `ApiSlot`, beside `repeated`, so a parent in another file reads it too. On Qwik, a `repeated` or `inFill` default slot is the render prop `default$`, as a scoped default slot is, and a parent fills it with `default$={() => …}`. A `<component is>` whose candidates take the default fill differently is one tag per candidate, each with only the fill it takes.

  Codegen's JSX dialect takes an optional `defaultFillAsProp` hook, which the Qwik dialect sets. ADR-0128 records it. The other six targets' outputs don't change.

  A hand-written Qwik consumer of a component whose default slot is `repeated` or `inFill` now passes its content as `default$`, since children passed as they are render nothing. A component that renders its default slot once, outside any fill a child renders, keeps `<Slot />`.

- 6bf7b6f: Pass a prop, a model or an event a root component declares on to that declaration, on every target. `<Primary tone="loud" v-model:value={state.value} onClick={(count) => …} />`, where `Primary`'s root is `Base` and `Base` declares all three, used to be UF1002. Now each reaches `Base`'s own declaration with `Base`'s types, through a chain of root components too.

  A prop or an event `Primary` sets on `Base` itself passes on as well: the consumer's prop wins, `undefined` included, and both listeners run, `Primary`'s own first. A model `Primary` binds on `Base` itself, and every name of a root component with type parameters, stay UF1002, each with a message that says why.

  The analyser adds what passes on to the component's API, after its own props, models and events, and records it in `ComponentApi.forwards` and `UfComponent.forwards`, which ADR-0130 describes. `ComponentApi.rootDeclarations` now holds only what stays UF1002, each `ApiRootDeclaration` with `through` and `reason`, and `ApiMember` takes a model's `default`. Codegen exports `requiredSetOn`.

  React, Solid and Qwik type and spread the names as before, and merge what the component sets itself. Svelte and Astro type the rest with `ComponentProps<typeof Base>`, and Svelte binds a model it passes on as `$bindable`. Angular declares an input, a model and an output for each name, typed through the root component's class. Vue passes them on natively, and its output doesn't change.

  In an author's editor, a component now takes any name beside the ones it types, through `UndeclaredAttributes`, which `@uxfront/unframework/jsx-runtime` exports: TypeScript can't see a component's root, so a passed-on prop would otherwise be a false error. A name nothing takes, like a misspelt prop, is no longer a type error there, and the compiler still reports it (UF3035, with "Did you mean…?").

  On Angular, a component that passes on a prop a component further down sets itself declares a reserved record input, `ufPassed`, which carries whether a consumer passed the prop at all. A hand-written Angular consumer never binds it, and `ufPassed` is now a reserved name on every Angular component (UF2003), as `ufAttributes` is.

### Patch Changes

- 666284a: Update `csstype` to 3.2.4 in `@uxfront/unframework`, `magic-string` to 1.4.5 in `@unframework.dev/codegen` and `@unframework.dev/unplugin`, and `parse5` to 8.1.1 in `@unframework.dev/testing`. The new ranges are `^3.2.4`, `^1.4.5` and `^8.1.1`.
- 666284a: Update `oxfmt` to 0.80.0 in `@unframework.dev/codegen`. The compiler's formatting step gives the same output as with 0.71.0.
- 666284a: Update the compiler's toolchain: `vite` 8.3.8, `rolldown` 1.3.3, `unplugin` 3.7.0, `astro` 7.4.13, `oxc-parser`, `oxc-codegen` and `@oxc-project/types` 0.160.0, and `@typescript-eslint/scope-manager` 8.74.0. `@unframework.dev/codegen` takes the oxc packages and the `vite` peer, `@unframework.dev/parser` and `@unframework.dev/type-oracle` take `oxc-parser`, `@unframework.dev/analyzer` takes the scope manager, `@unframework.dev/unplugin` takes `unplugin` and the `vite` and `astro` peers, and `@unframework.dev/visual` takes the `vite` peer. The compiled output doesn't change.

  Since oxc 0.155, oxc's JSX decodes a surrogate reference as Babel and esbuild do, so the analyser now reads them the same way (ADR-0127). A surrogate pair written as two references, like `&#xD83D;&#xDE00;`, reads as 😀 with no diagnostic. A lone one, like `&#xD83D;`, is UF3010, as a raw lone surrogate already was, instead of UF3009.

- 666284a: Update `postcss` to 8.5.33 in `@unframework.dev/codegen`.
- Updated dependencies [5b03f5d]
- Updated dependencies [4d4b2c9]
- Updated dependencies [6bf7b6f]
- Updated dependencies [666284a]
- Updated dependencies [1d67ac9]
  - @unframework.dev/ir@0.5.0
  - @unframework.dev/diagnostics@0.6.0
  - @unframework.dev/parser@0.1.2

## 0.4.0

### Minor Changes

- bde7690: Add `isDev`, for code that runs only in a development build. Import it from `@uxfront/unframework` and write `if (isDev) { … }` at the top of the setup or in client code, to warn a component's author without shipping the warning: `if (isDev) { if (!label) console.warn("IconButton has no accessible name."); }`. Each target writes its framework's own check, which a production build drops: `process.env.NODE_ENV !== "production"` on React, Vue and Svelte, `isDev` from `solid-js/web`, `@solidjs/web` or `@qwik.dev/core/build` on Solid, Solid 2 and Qwik, `ngDevMode` on Angular and `import.meta.env.DEV` on Astro. Any other read of `isDev` is the new error UF2040. A React, Vue or Svelte server reads `process.env.NODE_ENV` as it runs, so start a production server with `NODE_ENV=production`.

  `ToolchainContext` takes an optional `mode`, `"production"` or `"development"`, which Qwik's `frameworkEmit` reads.

- bde7690: Pass a consumer's attributes, listeners and ref through to a component's root on every target. An attribute or a DOM listener a component doesn't declare now lands on its root element, or passes on to its root component, where it used to be UF3035 or UF3036: `<SaveButton id="save" aria-describedby="hint" type="submit" onFocus={track} />`. The consumer's value wins over the root's own, and `class` and `style` merge as before. A `ref` on a component that doesn't call `defineExpose` holds its root element, typed as that element: `useTemplateRef<HTMLButtonElement>()`. To put what a consumer passes on another element, set `defineOptions({ inheritAttrs: false })` and spread the props' rest on it, `function Field({ label, ...rest }: FieldProps)` with `<input {...rest} />`.

  Each target writes it its own way, which ADR-0118 records. Two changes to what the outputs declare:

  - React's `<Name>Attributes` is now a type alias of the root element's props, without the component's own.
  - Angular reserves `ufAttributes`, `ufListeners` and `ufElement` as prop names (UF2003), since a component that takes fallthrough declares them. A hand-written Angular consumer passes an attribute in `[ufAttributes]`, since one written on the host stays on the host.

- f29ccaa: A shared helper module's id in the unplugin now names its target: `<helper root>/_unframework/<target>/<file>`. Two plugins for different targets in one Vite server, like React and Solid islands in one Astro app, no longer share one module where both emit a helper of one name, such as `cx.ts`. Outputs still import `_unframework/<file>`, and `api.getCompiled` takes that path or the new id. Angular's ngtsc step and Astro's render server read the new ids.

  Angular shares its `Fallthrough` directive in `_unframework/` (ADR-0121), with the types of its listeners' record in `Listeners.ts`: `Listeners`, and `SvgListeners` for an SVG element. Each component that takes what its consumer passes imports them, the types with `import type`.

  `lintWithEslint` in `@unframework.dev/codegen/toolchain-node` sends ESLint its request on standard input, not as one command-line argument. A large file list no longer fails with `spawn E2BIG` on Linux.

- 487bad7: Helpers live in shared modules (ADR-0121). A target puts each helper it emits for a missing primitive through `EmitContext.helper` into one module per helper, `_unframework/<file>` at the root of the output tree, which every output imports. React shares its helpers this way, so a tree holds each once. `compile()` now returns the helper modules beside the components, lists their paths in `CompileResult.helpers`, and takes a `helperRoot` option. A caller that writes only the component files must write the helper modules too. The CLI writes each once per tree, `--package` carries them, and the unplugin loads each from one virtual id per graph, with a `helperRoot` option. UF1104 also covers a shared module that would take a helper module's place.

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [03b6dab]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [487bad7]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/diagnostics@0.5.0

## 0.3.0

### Minor Changes

- 348db69: Let a `<component is>` over tags be a component's root that a parent styles. A parent's `class` and `style` now merge into whichever tag renders, as into a one-element root, and so does a styled parent's scope attribute. An attribute that only some of the tags take, like `href` on `is={href ? "a" : "button"}`, is accepted and renders only on those tags, where it used to be UF3006. So one component can render a link or a button with one styled root.

  `ComponentApi.root` has a new value, `"dynamic"`, with the tags in `ComponentApi.rootTags`. `ComponentApi.rootUnlisted` marks a `<component is>` root whose tags the API can't read, and `DynamicNode.only` lists the attributes only some tags take. Code that switches on every value of `ComponentApi.root` must handle `"dynamic"`. React also compiles a listener on a `<component is>` over tags, which failed to emit before.

### Patch Changes

- Updated dependencies [348db69]
  - @unframework.dev/ir@0.3.0
  - @unframework.dev/diagnostics@0.4.0

## 0.2.1

### Patch Changes

- Updated dependencies [90d0393]
  - @unframework.dev/diagnostics@0.3.1

## 0.2.0

### Minor Changes

- de1d9d0: Add async setup: a component may be `async` and declare what it waits for as `const user = await loadUser(id)` at the top of its setup. The server renders what it loaded, a client mount renders once the setup resolves, and a hydrated page keeps the server's HTML while the setup runs again. Async components compile to all seven targets, and the JSX types accept one as a tag.

  An `await` that isn't the whole value of a top-level `const` is UF2038, and an `await` after another setup item, or one that reads more than props, module values and earlier awaits, is UF2039. An async component as a `<component is>` candidate is UF1002 for now.

  Two hosts do one thing each: a hand-written Vue parent wraps an async component in `<Suspense>`, and a Svelte app sets `compilerOptions.experimental.async` for the files that await. On Svelte, a `provide` that reads an awaited value is UF1002.

  `@unframework.dev/target-svelte`'s mount and hydrate adapters now make a prop's state without writing it, so a component mounted after an async one, in Svelte's async mode, no longer fails with `state_unsafe_mutation`.

  `@unframework.dev/testing`'s hydrate projects now give the focus back to the hydrated view after the client render they compare it with, so a component that focuses as it mounts keeps the focus.

- de1d9d0: Directives now work on each row a list renders, and in a scoped slot's fill, with a value that reads the row's item or the fill's props: `items.map((item) => <li key={item.id} v-tooltip={item.label}>…</li>)`. Each element runs its own hooks with its own value, on every target that runs directives. These two uses were UF1002 before.
- de1d9d0: Add directives, which package a behaviour an element takes, like a focus trap or a click outside. Declare one once with `defineDirective<T>({ mounted, updated, unmounted })` and apply it as `v-name={value}`. Its hooks run in the browser only, with a descendant's before its ancestor's, and `updated` runs only after a render that changes the value. Directives compile to all seven targets, and Astro renders the element without them.

  `.uf.ts` modules may now export directives beside their composables, and each compiles to one module per target. A directive outside the canonical form is UF2037, `v-name` with no directive of that name is UF3055, and a directive on a component or with a value built in place is UF3056.

- de1d9d0: Keep a keyed item's element while its list reorders, or replaces the item with another object of the same key, so the row keeps its typed text and state, and its focus where it keeps its place. A new capability, `keyed-identity`, declares it: native on React, Vue, Svelte, Angular and Qwik, emulated on Solid, whose list now goes through an inline `KeyedFor` that follows the source's `key`, and unsupported on Astro (UF4001, info), which renders a list once on the server.
- de1d9d0: Add `innerHTML={markup}` on an HTML element, which sets its content to a string of markup on all seven targets, where it was UF1002. Every use warns that the markup isn't escaped (UF3051, `raw-html`), and children beside it, a void element or a text-only element is UF3052 (`raw-html-content`). Angular passes the markup through an inline `TrustedHtmlPipe`, so its sanitiser doesn't drop attributes the other targets keep.
- de1d9d0: Add `<Teleport to>`, which mounts one element at the end of another part of the page once the component has mounted, like a dialog or a toast. It compiles to all seven targets, and Astro renders nothing for it. The server renders none of it, and it unmounts with its component. A bound or empty `to` is UF3053, and content other than one element is UF3054.

  React packages now peer on `react-dom`, whose `createPortal` a `<Teleport>` needs.

  `@unframework.dev/testing` now captures what a view appends to `<body>`: the DOM, ARIA, geometry, screenshot and axe checks cover it after the view's container, and the view's queries reach what it holds. A test that leaves an element in `<body>` once its views are unmounted now fails, naming the element.

- de1d9d0: Add `<Transition name appear>`, which runs Vue's enter and leave classes on an element as a condition shows or hides it, so a stylesheet animates it. Its child is one element, or one conditional of elements, and a leaving element stays in its place until its transition ends. Transitions compile to all seven targets, the server renders the settled child, and Astro renders the settled child only.

  A child that isn't one element or one conditional of elements is UF3057, and a bound or empty `name` or a bound `appear` is UF3058.

  `@unframework.dev/testing` now waits, as it settles a page before each capture, until no transition or animation runs, for at most 2 seconds. One still running then fails the test.

  On Svelte and Solid, a directive with only an `unmounted` hook no longer imports `untrack` or reads its value, which their linters reported.

### Patch Changes

- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
  - @unframework.dev/diagnostics@0.3.0
  - @unframework.dev/ir@0.2.0

## 0.1.3

### Patch Changes

- Updated dependencies [58736dd]
  - @unframework.dev/diagnostics@0.2.0

## 0.1.2

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/diagnostics@0.1.1
  - @unframework.dev/ir@0.1.1
  - @unframework.dev/parser@0.1.1

## 0.1.1

### Patch Changes

- 51da760: Write a bound `value` beside a radio's or a checkbox group's `v-model` as `value={…}` on Svelte, so Svelte's server render marks the input whose value the model holds as `checked`, as every other target does. The object spread it used before, `{...{ value: … }}`, rendered no `checked` on the server.

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/diagnostics@0.1.0
  - @unframework.dev/ir@0.1.0
  - @unframework.dev/parser@0.1.0
