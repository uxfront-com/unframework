# @unframework.dev/target-angular

## 0.8.5

### Patch Changes

- @unframework.dev/codegen@0.11.1

## 0.8.4

### Patch Changes

- Updated dependencies [4d65fac]
  - @unframework.dev/codegen@0.11.0

## 0.8.3

### Patch Changes

- Updated dependencies [3a33bab]
  - @unframework.dev/codegen@0.10.0

## 0.8.2

### Patch Changes

- 2e00a20: Start a slider at its model when its `min`, `max` or `step` is bound. An `<input type="range">` with a `max` of 200 and a `v-model` of 150 showed 100 on Angular, on Solid 2 when the `max` came after the `v-model`, and on Solid and Qwik when the slider was also its component's root. The browser had fitted the value to its default bounds before the real ones arrived. Now the value is written after the bounds, so Solid, Solid 2 and Qwik may print a slider's `v-model` after them, and Angular binds the `NumberText` directive on every slider. `JsxDialect` in `@unframework.dev/codegen` gets an optional `writesInOrder`, which asks for that order.
- Updated dependencies [2e00a20]
  - @unframework.dev/codegen@0.9.1

## 0.8.1

### Patch Changes

- d03b732: Speed up the Angular toolchain's compiles by remembering what the disk says under `node_modules` for the rest of the process. Before, each module's compile looked up every Angular and TypeScript file again, which was most of its time. Now a lookup under `node_modules` runs once per process, so the Vite plugin, `frameworkCompile` and `typecheck` from `@unframework.dev/target-angular/toolchain` give the same results sooner. A package installed or removed under `node_modules` while that process runs isn't seen until it restarts.
- d03b732: Speed up the Angular toolchain's Vite plugin by compiling each module once per process. Before, every Vite server built with `vite(...)` from `@unframework.dev/target-angular/toolchain` compiled the modules it served on its own, so a process running the `ssr`, `browser` and `hydrate` projects compiled each module three times. Now a module that another server in the same process already compiled, from the same sources, sheets and children, gets that compile's code, source map and diagnostics, and a module whose source changed compiles again.

## 0.8.0

### Minor Changes

- 1805eb9: Let context reach content passed through a wrapper on Angular. A component that renders a provider and passes its own slot into it, like `<Provider>{{ default: () => slots.default?.() }}</Provider>`, gave the content its consumer passed the `inject` fallback on Angular, with no warning, while the other six targets read the provider's value. Now that content reads the provider the wrapper renders, in the browser and in the server's markup, through a forward, an element around the slot, a named slot and a wrapper of a wrapper, and the nearest provider wins. Every consumer template on Angular now renders with its outlet's injector, `[ngTemplateOutletInjector]="'outlet'"`. The IR adds `ComponentApi.provides`, set where a component calls `provide`, and `wrapped` on `ApiSlot` and `SlotDeclaration`, set on a slot a component renders inside a fill of such a child. The other six targets' output doesn't change. **Breaking:** on Angular, the default slot of a component that renders it inside a provider is now a template, so a hand-written Angular consumer passes `<ng-template uf<Component>Default>` around its content in place of plain children, which now render nothing.

### Patch Changes

- 7444808: Keep a plain `id` or `title` off a compiled component's host element on Angular, where the component declares that prop or model. Writing `id="filters"` on `<uf-panel>` left the `id` on the host as well as on the element the component renders, so a button's `popovertarget="filters"` found the host and opened nothing, and a plain `title` applied to the whole component. Now only the component gets the value, in the browser and in the server's markup, so you no longer need `[id]="'filters'"`. A component that doesn't declare the prop keeps a plain one on its host, as before. A selector that finds a host by its `id` or `title`, like `uf-panel[title]`, stops matching.
- 616ecda: Show a control's model again on Angular and Qwik when other code writes it back to the value it had: a watcher, a listener on an element around the control, a component's consumer, or the own listener of a checkbox, a radio or a `<select>`. The control kept what the person entered, and the model said something else. Now it shows the model, as on Vue, and so does a component's `v-model:name`. Text that nothing writes back stays as typed. Only a component whose own code can write the model back gets new code. Angular's output gets `_unframework/injectShowModel.ts`, in place of `showModelText.ts`, and `injectShowChildModel.ts`. Qwik's gets `_unframework/showModel.ts` and `passModel.ts`. `@unframework.dev/codegen` exports `writeBacks`, which finds those models, and its type `AnyModelAttribute`.
- 79754ac: Keep a minus sign, a decimal point or an `e` typed over a number in an `<input type="number">` with a `v-model`. The field lost it on Angular and Qwik, so `-5` became `5`, `2e0` became `0` and, in Chromium on macOS, `1.5` became `5`, in the field and in the model. Now both hold the number that was typed, as on Vue. Angular's output binds `[ufNumberText]` in place of `[value]` on a number field, through a new directive, `_unframework/NumberText.ts`. In Qwik's output, `shown` of `_unframework/modelText.ts` returns `undefined` where the field is to keep text that reads as empty.
- Updated dependencies [1805eb9]
- Updated dependencies [616ecda]
  - @unframework.dev/ir@0.10.0
  - @unframework.dev/codegen@0.9.0

## 0.7.1

### Patch Changes

- f5f5215: Show the model again when a text field's own listener writes it back to the value it had, like a tag field that empties after each tag. The field kept the typed text on React (with `v-model_trim`, `v-model_number`, a number input, or a `v-model_lazy` field's `onBlur`), on Angular (every text field) and on Qwik (a `v-model_lazy` field committed with Enter). Now it shows what the listener left, as on Vue, and still keeps text that's half typed. In React's output, `onChange` and `onBlur` of `_unframework/useModelText.ts` return a function that the field's handler calls last. Angular's output gets a new helper, `_unframework/showModelText.ts`, and Qwik's `_unframework/modelText.ts` has a new `cast` method.
- Updated dependencies [9b01bce]
  - @unframework.dev/ir@0.9.0
  - @unframework.dev/codegen@0.8.0

## 0.7.0

### Minor Changes

- 316e9d3: Support testing and forwarding the default slot on Angular and Qwik, so `slots.default ? … : null` compiles and behaves the same on all seven targets. A default slot a component tests or forwards is now `tested` in the IR, and it's a template on Angular, `<ng-template uf<Component>Default>` read as `this.defaultTemplate()`, and the render prop `default$` on Qwik. Hand-written Angular and Qwik consumers of such a component pass the slot that way, since children passed as they are render nothing. The `default-slot-presence` cells are native, and their UF4001 errors are gone. Whether the default slot is filled is now read from what the consumer wrote: no children, only whitespace, `{null}`, `{undefined}`, `<></>` or a `default` member that returns one of these leaves it empty, and anything else fills it. Two compiled outputs change with that rule. On React, Solid and Solid2, a fill that renders nothing at run time, like a conditional, another slot's outlet or, on Solid and Solid2, a child component that renders nothing or an empty list, passed to a component that tests its default slot, now shows the filled branch. On Vue, React, Svelte, Solid and Solid2, `<X> </X>` no longer passes `" "` to any child. Astro now forwards the default slot into a child's named slot. `@unframework.dev/codegen` adds the `filledChildren` hook to `JsxDialect` and exports `jsxChildrenArray`.

### Patch Changes

- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/codegen@0.7.0
  - @unframework.dev/ir@0.8.0

## 0.6.1

### Patch Changes

- Updated dependencies [c729446]
- Updated dependencies [a241d54]
  - @unframework.dev/ir@0.7.0
  - @unframework.dev/codegen@0.6.1

## 0.6.0

### Minor Changes

- 650f63a: Spread the props' rest on one child component (ADR-0136). A component with `defineOptions({ inheritAttrs: false })` can write `<Control {...rest} />`, and a consumer's attributes, listeners and ref land on the child's fallthrough element, while its `class` and `style` stay on the root. The rest may also sit in a slot's fill the child renders once at most, for an element or a component.

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/codegen@0.6.0

## 0.5.1

### Patch Changes

- e1066c6: Keep the READMEs that npm shows in the shared docs format. `@uxfront/unframework`'s uses American spelling, the targets' split their longest paragraphs in two, and `@unframework.dev/cli`'s writes each command's heading in code formatting. Every anchor and every fact stays the same.
- @unframework.dev/codegen@0.5.1

## 0.5.0

### Minor Changes

- 5b03f5d: Render a default slot on Angular in each place where a component renders it more than once at a time: in each row of a list, in two places at once like a header and a footer, in both branches of a `<Transition>` while one leaves, or in a fill its child renders per row. Angular used to render the parent's content in one of those places only, and the others rendered the slot empty.

  The analyser now marks such a slot `repeated`, on `SlotDeclaration` and on `ApiSlot`, so a parent in another file reads it too. On Angular, a `repeated` default slot is a directive the component's file exports, `<Component>Default` with the selector `ng-template[uf<Component>Default]`, as a scoped default slot is, and each place renders the template the parent passes.

  `PrintedFill` and `PrintedSlotOutlet` take a `template` flag, which the Angular dialect reads. ADR-0126 records it. The other six targets' outputs don't change.

  **Breaking:** a hand-written Angular consumer of a component whose default slot is `repeated` now passes its content in `<ng-template uf<Component>Default>`, and imports the directive, since children passed as they are render nothing. A component that renders its default slot one place at a time keeps `<ng-content>`.

- 6bf7b6f: Pass a prop, a model or an event a root component declares on to that declaration, on every target. `<Primary tone="loud" v-model:value={state.value} onClick={(count) => …} />`, where `Primary`'s root is `Base` and `Base` declares all three, used to be UF1002. Now each reaches `Base`'s own declaration with `Base`'s types, through a chain of root components too.

  A prop or an event `Primary` sets on `Base` itself passes on as well: the consumer's prop wins, `undefined` included, and both listeners run, `Primary`'s own first. A model `Primary` binds on `Base` itself, and every name of a root component with type parameters, stay UF1002, each with a message that says why.

  The analyser adds what passes on to the component's API, after its own props, models and events, and records it in `ComponentApi.forwards` and `UfComponent.forwards`, which ADR-0130 describes. `ComponentApi.rootDeclarations` now holds only what stays UF1002, each `ApiRootDeclaration` with `through` and `reason`, and `ApiMember` takes a model's `default`. Codegen exports `requiredSetOn`.

  React, Solid and Qwik type and spread the names as before, and merge what the component sets itself. Svelte and Astro type the rest with `ComponentProps<typeof Base>`, and Svelte binds a model it passes on as `$bindable`. Angular declares an input, a model and an output for each name, typed through the root component's class. Vue passes them on natively, and its output doesn't change.

  In an author's editor, a component now takes any name beside the ones it types, through `UndeclaredAttributes`, which `@uxfront/unframework/jsx-runtime` exports: TypeScript can't see a component's root, so a passed-on prop would otherwise be a false error. A name nothing takes, like a misspelt prop, is no longer a type error there, and the compiler still reports it (UF3035, with "Did you mean…?").

  On Angular, a component that passes on a prop a component further down sets itself declares a reserved record input, `ufPassed`, which carries whether a consumer passed the prop at all. A hand-written Angular consumer never binds it, and `ufPassed` is now a reserved name on every Angular component (UF2003), as `ufAttributes` is.

### Patch Changes

- 5b03f5d: Render a default slot on Angular in whichever place renders it, where its places render one at a time. A default slot under a conditional, a teleport, a transition or another slot's fallback inside a `<component is>`, or one in both branches of a conditional, like `{href ? <b>{slots.default?.()}</b> : <i>{slots.default?.()}</i>}`, used to render the parent's content in one place only, and the other places rendered the slot empty, without its fallback.

  Angular projects a parent's content into one `<ng-content>` only, so the template now declares it once, before the `@switch` or the `@if` that holds every place, and each place renders it with `ngTemplateOutlet`. A place whose fallback reads a name its conditional narrows keeps that fallback where it is, in an `<ng-template>` it passes on.

  ADR-0125 records it.

- 3b65d8c: Report a binding in a `<component is>` case that Angular binds nothing in. A case whose element holds `{{` in a static attribute, like `<component is={href ? "a" : "button"} href={href} title="a {{ b }}">`, is printed in Angular's `ngNonBindable` region (ADR-0037).

  A binding on that element or inside it used to fail the Angular target with an internal error (UF9001). It is now UF1002 at the binding. The other targets compile it as before.

- Updated dependencies [5b03f5d]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [4d4b2c9]
- Updated dependencies [6bf7b6f]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [1d67ac9]
  - @unframework.dev/ir@0.5.0
  - @unframework.dev/codegen@0.5.0

## 0.4.1

### Patch Changes

- d3925a2: Render a default slot in every case of a `<component is>` on Angular. A component like `<component is={href ? "a" : "button"}>{slots.default?.() ?? label}</component>` used to render the parent's content in one tag only, and the other tags rendered the slot empty, without its fallback.

  Angular projects a parent's content into one `<ng-content>` only, so the template now declares the slot once, in an `<ng-template>` before its `@switch`, and each `@case` renders it with `ngTemplateOutlet`.

  ADR-0124 records it. The other six targets' outputs don't change.

## 0.4.0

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

- 18cd60b: Angular shares its helpers in `_unframework/` (ADR-0121). `ScopeAttributes`, `TextCaret`, `TrustedHtmlPipe`, `styleObject`, the model helpers, `queueHook` and one directive per listener event and option are modules of their own, which every component imports and lists in its `imports`. `Transition` and `TransitionRegion` stay inline, because `inject` finds a region across component hosts. `api.getCompiled` in the unplugin now also gives a shared helper module's text, so Angular's ngtsc reads each one and compiles it ahead of time.
- f29ccaa: A shared helper module's id in the unplugin now names its target: `<helper root>/_unframework/<target>/<file>`. Two plugins for different targets in one Vite server, like React and Solid islands in one Astro app, no longer share one module where both emit a helper of one name, such as `cx.ts`. Outputs still import `_unframework/<file>`, and `api.getCompiled` takes that path or the new id. Angular's ngtsc step and Astro's render server read the new ids.

  Angular shares its `Fallthrough` directive in `_unframework/` (ADR-0121), with the types of its listeners' record in `Listeners.ts`: `Listeners`, and `SvgListeners` for an SVG element. Each component that takes what its consumer passes imports them, the types with `import type`.

  `lintWithEslint` in `@unframework.dev/codegen/toolchain-node` sends ESLint its request on standard input, not as one command-line argument. A large file list no longer fails with `spawn E2BIG` on Linux.

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [f29ccaa]
- Updated dependencies [487bad7]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/codegen@0.4.0

## 0.3.0

### Minor Changes

- 348db69: Let a `<component is>` over tags be a component's root that a parent styles. A parent's `class` and `style` now merge into whichever tag renders, as into a one-element root, and so does a styled parent's scope attribute. An attribute that only some of the tags take, like `href` on `is={href ? "a" : "button"}`, is accepted and renders only on those tags, where it used to be UF3006. So one component can render a link or a button with one styled root.

  `ComponentApi.root` has a new value, `"dynamic"`, with the tags in `ComponentApi.rootTags`. `ComponentApi.rootUnlisted` marks a `<component is>` root whose tags the API can't read, and `DynamicNode.only` lists the attributes only some tags take. Code that switches on every value of `ComponentApi.root` must handle `"dynamic"`. React also compiles a listener on a `<component is>` over tags, which failed to emit before.

### Patch Changes

- Updated dependencies [348db69]
  - @unframework.dev/ir@0.3.0
  - @unframework.dev/codegen@0.3.0

## 0.2.1

### Patch Changes

- @unframework.dev/codegen@0.2.1

## 0.2.0

### Minor Changes

- de1d9d0: Add async setup: a component may be `async` and declare what it waits for as `const user = await loadUser(id)` at the top of its setup. The server renders what it loaded, a client mount renders once the setup resolves, and a hydrated page keeps the server's HTML while the setup runs again. Async components compile to all seven targets, and the JSX types accept one as a tag.

  An `await` that isn't the whole value of a top-level `const` is UF2038, and an `await` after another setup item, or one that reads more than props, module values and earlier awaits, is UF2039. An async component as a `<component is>` candidate is UF1002 for now.

  Two hosts do one thing each: a hand-written Vue parent wraps an async component in `<Suspense>`, and a Svelte app sets `compilerOptions.experimental.async` for the files that await. On Svelte, a `provide` that reads an awaited value is UF1002.

  `@unframework.dev/target-svelte`'s mount and hydrate adapters now make a prop's state without writing it, so a component mounted after an async one, in Svelte's async mode, no longer fails with `state_unsafe_mutation`.

  `@unframework.dev/testing`'s hydrate projects now give the focus back to the hydrated view after the client render they compare it with, so a component that focuses as it mounts keeps the focus.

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
  - @unframework.dev/codegen@0.2.0
  - @unframework.dev/ir@0.2.0

## 0.1.3

### Patch Changes

- @unframework.dev/codegen@0.1.3

## 0.1.2

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/codegen@0.1.2
  - @unframework.dev/ir@0.1.1

## 0.1.1

### Patch Changes

- Updated dependencies [51da760]
  - @unframework.dev/codegen@0.1.1

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/codegen@0.1.0
  - @unframework.dev/ir@0.1.0
