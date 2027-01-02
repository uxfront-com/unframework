# @uxfront/unframework

## 0.13.0

### Minor Changes

- Packages changed in this release: `@unframework.dev/testing`.

### Patch Changes

- Updated dependencies [782e5e3]
  - @unframework.dev/testing@0.5.1
  - @unframework.dev/visual@0.10.3

## 0.12.5

### Patch Changes

- Updated dependencies [b200f86]
- Updated dependencies [408be02]
  - @unframework.dev/testing@0.5.0
  - @unframework.dev/visual@0.10.2

## 0.12.4

### Patch Changes

- @unframework.dev/compiler@0.7.5
  - @unframework.dev/testing@0.4.10
  - @unframework.dev/cli@0.5.7
  - @unframework.dev/visual@0.10.1

## 0.12.3

### Patch Changes

- Updated dependencies [e8e4411]
  - @unframework.dev/visual@0.10.0
  - @unframework.dev/cli@0.5.6
  - @unframework.dev/compiler@0.7.4
  - @unframework.dev/testing@0.4.9

## 0.12.2

### Patch Changes

- @unframework.dev/compiler@0.7.3
  - @unframework.dev/testing@0.4.8
  - @unframework.dev/cli@0.5.5
  - @unframework.dev/visual@0.9.2

## 0.12.1

### Patch Changes

- Updated dependencies [ae53247]
  - @unframework.dev/testing@0.4.7
  - @unframework.dev/visual@0.9.1
  - @unframework.dev/compiler@0.7.2
  - @unframework.dev/cli@0.5.4

## 0.12.0

### Minor Changes

- e1419e2: Read the index of a preview you reference by URL each time the composed page loads. Before, `unframework preview build` wrote it into the page, so a new example in a reference didn't show until you built the composed page again. Now it shows on the next load, and a reference that was down during the build shows once it's up. The referenced host has to send `Access-Control-Allow-Origin` with `preview.json`, and the build warns when it doesn't. Any page can now show your preview's examples as written, and `preview.shells` is what lets a page set controls and show components. `PreviewIndex` gains an optional `unlisted`, and `buildPreview` also returns `warnings`. References by path work as before. **Breaking:** a reference on another origin no longer shows until its host sends that header for `preview.json`, so add it before you publish a page built with this version. The Astro frame of a reference built with 0.11.0 is left out until you build that preview again, since it could show another example.

### Patch Changes

- Updated dependencies [e1419e2]
  - @unframework.dev/visual@0.9.0
  - @unframework.dev/compiler@0.7.1
  - @unframework.dev/cli@0.5.3
  - @unframework.dev/testing@0.4.6

## 0.11.0

### Minor Changes

- 4d65fac: Build several targets at once in `unframework preview build`, each in a process of its own. Before, the targets built one after another, so a preview of seven frameworks waited for each in turn. Now as many build at once as your machine has cores, and `--concurrency <n>` or `preview.concurrency` in `unframework.config.ts` sets another number. Every line a target prints starts with its name, like `[react]`, and when one fails, the build stops the others and the error names it. A build needs more memory this way, so lower the number if your machine runs out. With `1`, the targets build one after another as before, and their lines have no name in front. `buildPreview` takes `concurrency`, and `PreviewConfig` and `ResolvedPreviewConfig` have it too.
- 4d65fac: Add references to `unframework preview build`, so one preview can show others you've already built, with none of their targets built again. Before, a preview of every target had to build each one from source, even when CI had just built them one by one. Now you name built previews by URL or path in `preview.references`, or with `--reference <name>=<url or path>`, and `--references-only` writes the page alone. Every built preview publishes a `preview.json` index for this. A preview referenced by URL lists the origins that may show it in `preview.shells`, and answers only its own origin by default. `buildPreview` takes `references` and `referencesOnly` and also returns `references` and `unavailable`, `@unframework.dev/visual` exports the `PreviewIndex` and `UnavailableReference` types, and `@unframework.dev/compiler` exports `previewReferences` and the `PreviewConfig`, `PreviewReference` and `ResolvedPreviewConfig` types.

### Patch Changes

- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
  - @unframework.dev/visual@0.8.0
  - @unframework.dev/compiler@0.7.0
  - @unframework.dev/testing@0.4.5
  - @unframework.dev/cli@0.5.2

## 0.10.5

### Patch Changes

- Updated dependencies [dbd6d3e]
  - @unframework.dev/compiler@0.6.0
  - @unframework.dev/visual@0.7.8
  - @unframework.dev/cli@0.5.1
  - @unframework.dev/testing@0.4.4

## 0.10.4

### Patch Changes

- Updated dependencies [88e9fd6]
- Updated dependencies [154d3d0]
  - @unframework.dev/testing@0.4.3
  - @unframework.dev/cli@0.5.0
  - @unframework.dev/visual@0.7.7
  - @unframework.dev/compiler@0.5.6

## 0.10.3

### Patch Changes

- @unframework.dev/compiler@0.5.5
  - @unframework.dev/testing@0.4.2
  - @unframework.dev/visual@0.7.6
  - @unframework.dev/cli@0.4.6

## 0.10.2

### Patch Changes

- @unframework.dev/compiler@0.5.4
  - @unframework.dev/testing@0.4.1
  - @unframework.dev/cli@0.4.5
  - @unframework.dev/visual@0.7.5

## 0.10.1

### Patch Changes

- @unframework.dev/cli@0.4.4

## 0.10.0

### Minor Changes

- 6c5ffd6: Stop passing a Qwik slot under a prop name that an app's Qwik build strips. Before, a parent filled a slot named `action` as `action$={() => …}`, and Qwik's Vite plugin turned that fill into a no-op in the app's client build, so it rendered nothing and its call threw `Code(Q14)`. Now the slot's prop is `actionSlot$`, in the component's `<Name>Slots` interface and in every fill. A slot whose own name starts with a stripped name, like `route`, `server` or `client`, is `slot<Slot>$`, like `slotRoute$`, and two slots that would share one prop are UF1002. Every other slot keeps `<slot>$`. **Breaking:** a Qwik consumer that passed `action$` to a compiled component passes `actionSlot$`.

### Patch Changes

- 2bb1180: Stop a Vue component from throwing when an inline handler on a child component reads a client global, as in `<Saver onSave={() => setTimeout(() => record("saved"), 0)} />`. The Vue output used to write that handler into the template, where Vue reads `setTimeout` from the component and throws `TypeError: _ctx.setTimeout is not a function`, so the timer never started. Now the handler moves to a script function the template names (`@save="onSave"`), with its parameter typed from the child's `defineEmits`, as a handler on an element already did. The same holds for a native listener passed to a component, like `onClick`. A handler the template can run stays in the template as before.
- Updated dependencies [d03b732]
- Updated dependencies [d03b732]
  - @unframework.dev/testing@0.4.0
  - @unframework.dev/compiler@0.5.3
  - @unframework.dev/visual@0.7.4
  - @unframework.dev/cli@0.4.3

## 0.9.1

### Patch Changes

- 1805eb9: Let context reach content passed through a wrapper on Angular. A component that renders a provider and passes its own slot into it, like `<Provider>{{ default: () => slots.default?.() }}</Provider>`, gave the content its consumer passed the `inject` fallback on Angular, with no warning, while the other six targets read the provider's value. Now that content reads the provider the wrapper renders, in the browser and in the server's markup, through a forward, an element around the slot, a named slot and a wrapper of a wrapper, and the nearest provider wins. Every consumer template on Angular now renders with its outlet's injector, `[ngTemplateOutletInjector]="'outlet'"`. The IR adds `ComponentApi.provides`, set where a component calls `provide`, and `wrapped` on `ApiSlot` and `SlotDeclaration`, set on a slot a component renders inside a fill of such a child. The other six targets' output doesn't change. **Breaking:** on Angular, the default slot of a component that renders it inside a provider is now a template, so a hand-written Angular consumer passes `<ng-template uf<Component>Default>` around its content in place of plain children, which now render nothing.
- @unframework.dev/compiler@0.5.2
  - @unframework.dev/testing@0.3.11
  - @unframework.dev/visual@0.7.3
  - @unframework.dev/cli@0.4.2

## 0.9.0

### Minor Changes

- 9b01bce: Accept `popover`, `popovertarget` and `popovertargetaction` in a template, static or bound, on an element or on a component that passes them to its root. Each one was UF1002 on every target, since Vue's element types don't declare them, so a component could only set them from script once mounted. Now the server's markup holds them, and a button opens its popover before any script loads. `jsx-runtime` types them: `popover` takes `"auto"` or `"manual"` on every HTML element, and `popovertarget` and `popovertargetaction` go on a `<button>` or an `<input>`. They leave `UNDECLARED_ATTRIBUTES`. The Vue target writes them as an object, `v-bind="{ popover: 'auto' }"`, so its output type-checks with Vue's types as published. A Vue template of your own that writes `popovertarget` on a compiled component still fails vue-tsc under `strictTemplates`, until Vue declares it.

### Patch Changes

- @unframework.dev/compiler@0.5.1
  - @unframework.dev/testing@0.3.10
  - @unframework.dev/visual@0.7.2
  - @unframework.dev/cli@0.4.1

## 0.8.0

### Minor Changes

- c5bfa1a: Import a child component from a package in place of its output files. The config's new `imports` field maps a glob of `.uf.tsx` files, relative to `srcDir`, to a package specifier, in which `{target}` becomes the target's id, like `{ "headless/*.uf.tsx": "@inkline/{target}" }`. Every target imports the child's components, keys and types from the package by their own names, a default import included, and Angular imports the child's slot directives from it too. The compiler still reads the child's API from its source, and the build leaves the mapped modules' outputs out of the tree and the barrel. `unframework build --config <file>` loads another config file, so one project can build both outputs. `compile()` takes the mapping as `childPackage`, and `ModuleImport` has a new `package` field.

### Patch Changes

- Updated dependencies [c5bfa1a]
  - @unframework.dev/compiler@0.5.0
  - @unframework.dev/cli@0.4.0
  - @unframework.dev/testing@0.3.9
  - @unframework.dev/visual@0.7.1

## 0.7.3

### Patch Changes

- Updated dependencies [c956682]
- Updated dependencies [c729446]
- Updated dependencies [c729446]
  - @unframework.dev/visual@0.7.0
  - @unframework.dev/cli@0.3.5
  - @unframework.dev/compiler@0.4.5
  - @unframework.dev/testing@0.3.8

## 0.7.2

### Patch Changes

- @unframework.dev/compiler@0.4.4
  - @unframework.dev/testing@0.3.7
  - @unframework.dev/visual@0.6.3
  - @unframework.dev/cli@0.3.4

## 0.7.1

### Patch Changes

- e1066c6: Keep the READMEs that npm shows in the shared docs format. `@uxfront/unframework`'s uses American spelling, the targets' split their longest paragraphs in two, and `@unframework.dev/cli`'s writes each command's heading in code formatting. Every anchor and every fact stays the same.
- Updated dependencies [e1066c6]
- Updated dependencies [1e29d53]
  - @unframework.dev/cli@0.3.3
  - @unframework.dev/testing@0.3.6
  - @unframework.dev/compiler@0.4.3
  - @unframework.dev/visual@0.6.2

## 0.7.0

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

- 666284a: Update the compiler's toolchain: `vite` 8.3.8, `rolldown` 1.3.3, `unplugin` 3.7.0, `astro` 7.4.13, `oxc-parser`, `oxc-codegen` and `@oxc-project/types` 0.160.0, and `@typescript-eslint/scope-manager` 8.74.0. `@unframework.dev/codegen` takes the oxc packages and the `vite` peer, `@unframework.dev/parser` and `@unframework.dev/type-oracle` take `oxc-parser`, `@unframework.dev/analyzer` takes the scope manager, `@unframework.dev/unplugin` takes `unplugin` and the `vite` and `astro` peers, and `@unframework.dev/visual` takes the `vite` peer. The compiled output doesn't change.

  Since oxc 0.155, oxc's JSX decodes a surrogate reference as Babel and esbuild do, so the analyser now reads them the same way (ADR-0127). A surrogate pair written as two references, like `&#xD83D;&#xDE00;`, reads as 😀 with no diagnostic. A lone one, like `&#xD83D;`, is UF3010, as a raw lone surrogate already was, instead of UF3009.

- 1d67ac9: Accept `closedby` on a `<dialog>`, and a bound `playsinline`, now that the authoring types and the Vue target follow Vue 3.5.46.

  Vue 3.5.46's element types declare `closedby` on `<dialog>`, so the vendored authoring types do too, and a static or bound `closedby` compiles on every target instead of reporting UF1002. Its values are `"any"`, `"closerequest"` and `"none"`, and a number bound to it is UF3018. Qwik's types don't declare it yet, so the Qwik target writes it as an object spread, `<dialog open {...{ closedby: closedBy }}>`, as it does for `<input list>`.

  Vue 3.5.46 also renders `:playsinline="false"` as no attribute, as Svelte does, so `playsinline` joins `BINDABLE_BOOLEAN_ATTRIBUTES` and a bound `playsinline` compiles on every target instead of reporting UF1002. `hidden`, `itemscope` and the `shadowroot*` attributes stay unbindable.

  ADR-0132 records both. UF1002's description no longer names `closedby`.

### Patch Changes

- 5b03f5d: Render a default slot on Angular in whichever place renders it, where its places render one at a time. A default slot under a conditional, a teleport, a transition or another slot's fallback inside a `<component is>`, or one in both branches of a conditional, like `{href ? <b>{slots.default?.()}</b> : <i>{slots.default?.()}</i>}`, used to render the parent's content in one place only, and the other places rendered the slot empty, without its fallback.

  Angular projects a parent's content into one `<ng-content>` only, so the template now declares it once, before the `@switch` or the `@if` that holds every place, and each place renders it with `ngTemplateOutlet`. A place whose fallback reads a name its conditional narrows keeps that fallback where it is, in an `<ng-template>` it passes on.

  ADR-0125 records it.

- 666284a: Update `csstype` to 3.2.4 in `@uxfront/unframework`, `magic-string` to 1.4.5 in `@unframework.dev/codegen` and `@unframework.dev/unplugin`, and `parse5` to 8.1.1 in `@unframework.dev/testing`. The new ranges are `^3.2.4`, `^1.4.5` and `^8.1.1`.
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [6c8556b]
  - @unframework.dev/testing@0.3.5
  - @unframework.dev/visual@0.6.1
  - @unframework.dev/compiler@0.4.2
  - @unframework.dev/cli@0.3.2

## 0.6.2

### Patch Changes

- Updated dependencies [8b4ec12]
  - @unframework.dev/visual@0.6.0

## 0.6.1

### Patch Changes

- d3925a2: Render a default slot in every case of a `<component is>` on Angular. A component like `<component is={href ? "a" : "button"}>{slots.default?.() ?? label}</component>` used to render the parent's content in one tag only, and the other tags rendered the slot empty, without its fallback.

  Angular projects a parent's content into one `<ng-content>` only, so the template now declares the slot once, in an `<ng-template>` before its `@switch`, and each `@case` renders it with `ngTemplateOutlet`.

  ADR-0124 records it. The other six targets' outputs don't change.

- @unframework.dev/compiler@0.4.1
  - @unframework.dev/testing@0.3.4
  - @unframework.dev/cli@0.3.1
  - @unframework.dev/visual@0.5.3

## 0.6.0

### Minor Changes

- bde7690: Add `isDev`, for code that runs only in a development build. Import it from `@uxfront/unframework` and write `if (isDev) { … }` at the top of the setup or in client code, to warn a component's author without shipping the warning: `if (isDev) { if (!label) console.warn("IconButton has no accessible name."); }`. Each target writes its framework's own check, which a production build drops: `process.env.NODE_ENV !== "production"` on React, Vue and Svelte, `isDev` from `solid-js/web`, `@solidjs/web` or `@qwik.dev/core/build` on Solid, Solid 2 and Qwik, `ngDevMode` on Angular and `import.meta.env.DEV` on Astro. Any other read of `isDev` is the new error UF2040. A React, Vue or Svelte server reads `process.env.NODE_ENV` as it runs, so start a production server with `NODE_ENV=production`.

  `ToolchainContext` takes an optional `mode`, `"production"` or `"development"`, which Qwik's `frameworkEmit` reads.

- bde7690: Pass a consumer's attributes, listeners and ref through to a component whose root is a `<component is>` over tags, on whichever tag renders. An attribute that every tag takes, like `id`, `title`, `aria-*` or `data-*`, and a DOM listener now land on the element that renders, where they used to be UF1002: `<Button href="#docs" id="docs" aria-describedby="hint" onClick={track} />`. An attribute that only some tags take is still UF1002, as `disabled` is on `<component is={href ? "a" : "button"}>`, since `<a>` doesn't take it: declare it as a prop and set it on the `<component is>`. A `ref` on such a component holds the element that renders, typed as the union of the tags' elements: `useTemplateRef<HTMLAnchorElement | HTMLButtonElement>()`.

  `ComponentApi` has a new field, `refTags`, the tags a ref may hold. Each target writes the rest its own way, which ADR-0122 records.

  On Angular, an element with a static attribute holding `{{` is printed where Angular binds nothing, so a child whose root is one takes nothing that falls through. A parent that passes it an attribute, a listener, `class` or `style` now gets UF1002 on Angular, where the Angular output used to drop it.

- bde7690: Pass a consumer's attributes, listeners and ref through to a component's root on every target. An attribute or a DOM listener a component doesn't declare now lands on its root element, or passes on to its root component, where it used to be UF3035 or UF3036: `<SaveButton id="save" aria-describedby="hint" type="submit" onFocus={track} />`. The consumer's value wins over the root's own, and `class` and `style` merge as before. A `ref` on a component that doesn't call `defineExpose` holds its root element, typed as that element: `useTemplateRef<HTMLButtonElement>()`. To put what a consumer passes on another element, set `defineOptions({ inheritAttrs: false })` and spread the props' rest on it, `function Field({ label, ...rest }: FieldProps)` with `<input {...rest} />`.

  Each target writes it its own way, which ADR-0118 records. Two changes to what the outputs declare:

  - React's `<Name>Attributes` is now a type alias of the root element's props, without the component's own.
  - Angular reserves `ufAttributes`, `ufListeners` and `ufElement` as prop names (UF2003), since a component that takes fallthrough declares them. A hand-written Angular consumer passes an attribute in `[ufAttributes]`, since one written on the host stays on the host.

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [487bad7]
  - @unframework.dev/compiler@0.4.0
  - @unframework.dev/cli@0.3.0
  - @unframework.dev/testing@0.3.3
  - @unframework.dev/visual@0.5.2

## 0.5.0

### Minor Changes

- 348db69: Let a `<component is>` over tags be a component's root that a parent styles. A parent's `class` and `style` now merge into whichever tag renders, as into a one-element root, and so does a styled parent's scope attribute. An attribute that only some of the tags take, like `href` on `is={href ? "a" : "button"}`, is accepted and renders only on those tags, where it used to be UF3006. So one component can render a link or a button with one styled root.

  `ComponentApi.root` has a new value, `"dynamic"`, with the tags in `ComponentApi.rootTags`. `ComponentApi.rootUnlisted` marks a `<component is>` root whose tags the API can't read, and `DynamicNode.only` lists the attributes only some tags take. Code that switches on every value of `ComponentApi.root` must handle `"dynamic"`. React also compiles a listener on a `<component is>` over tags, which failed to emit before.

### Patch Changes

- Updated dependencies [ba64fcf]
  - @unframework.dev/testing@0.3.2
  - @unframework.dev/compiler@0.3.2
  - @unframework.dev/visual@0.5.1
  - @unframework.dev/cli@0.2.2

## 0.4.1

### Patch Changes

- Updated dependencies [cbee4db]
- Updated dependencies [103d33c]
- Updated dependencies [60248fb]
- Updated dependencies [90d0393]
  - @unframework.dev/visual@0.5.0
  - @unframework.dev/testing@0.3.1
  - @unframework.dev/cli@0.2.1
  - @unframework.dev/compiler@0.3.1

## 0.4.0

### Minor Changes

- de1d9d0: Add async setup: a component may be `async` and declare what it waits for as `const user = await loadUser(id)` at the top of its setup. The server renders what it loaded, a client mount renders once the setup resolves, and a hydrated page keeps the server's HTML while the setup runs again. Async components compile to all seven targets, and the JSX types accept one as a tag.

  An `await` that isn't the whole value of a top-level `const` is UF2038, and an `await` after another setup item, or one that reads more than props, module values and earlier awaits, is UF2039. An async component as a `<component is>` candidate is UF1002 for now.

  Two hosts do one thing each: a hand-written Vue parent wraps an async component in `<Suspense>`, and a Svelte app sets `compilerOptions.experimental.async` for the files that await. On Svelte, a `provide` that reads an awaited value is UF1002.

  `@unframework.dev/target-svelte`'s mount and hydrate adapters now make a prop's state without writing it, so a component mounted after an async one, in Svelte's async mode, no longer fails with `state_unsafe_mutation`.

  `@unframework.dev/testing`'s hydrate projects now give the focus back to the hydrated view after the client render they compare it with, so a component that focuses as it mounts keeps the focus.

- de1d9d0: Add directives, which package a behaviour an element takes, like a focus trap or a click outside. Declare one once with `defineDirective<T>({ mounted, updated, unmounted })` and apply it as `v-name={value}`. Its hooks run in the browser only, with a descendant's before its ancestor's, and `updated` runs only after a render that changes the value. Directives compile to all seven targets, and Astro renders the element without them.

  `.uf.ts` modules may now export directives beside their composables, and each compiles to one module per target. A directive outside the canonical form is UF2037, `v-name` with no directive of that name is UF3055, and a directive on a component or with a value built in place is UF3056.

- de1d9d0: Add `solid@2`, a target for Solid 2. A project opts in with `targets: ["solid@2"]`: `solid` and `solid@1` still mean Solid 1, and the default targets stay the seven. Its output, tree and package subpath are named `solid2`.

  A configuration, `compile()`, the bundler plugin and `unframework test`, `visual` and `preview` take a target's framework and major as well as its name, and a major that doesn't exist names `solid@2`. On Vite, the plugin tells Solid 1's plugin from Solid 2's by the `solid-js` the app installs. `build --package` writes a `./solid2` subpath compiled by Solid 2's compiler, and a package with both Solid targets takes either `solid-js` major as its peer.

  A project that installs both Solid majors keeps Solid 2 in a directory of its own and points `package.resolveFrom.solid2` at it.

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
- Updated dependencies [2f1bd19]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
  - @unframework.dev/testing@0.3.0
  - @unframework.dev/compiler@0.3.0
  - @unframework.dev/visual@0.4.0
  - @unframework.dev/cli@0.2.0

## 0.3.0

### Minor Changes

- 58736dd: Add `unframework preview build`, which writes the preview as a static site that any static host serves at any path, and `buildPreview` in `@unframework.dev/visual`, which the command runs. Each target's frame is built with Vite on its dev server's configuration, and Astro is rendered at build time with each entry's initial props.

### Patch Changes

- Updated dependencies [58736dd]
- Updated dependencies [58736dd]
- Updated dependencies [58736dd]
  - @unframework.dev/visual@0.3.0
  - @unframework.dev/cli@0.1.5
  - @unframework.dev/compiler@0.2.3
  - @unframework.dev/testing@0.2.3

## 0.2.3

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/cli@0.1.4
  - @unframework.dev/compiler@0.2.2
  - @unframework.dev/testing@0.2.2
  - @unframework.dev/visual@0.2.2

## 0.2.2

### Patch Changes

- Updated dependencies [6b7c023]
  - @unframework.dev/cli@0.1.3

## 0.2.1

### Patch Changes

- @unframework.dev/compiler@0.2.1
  - @unframework.dev/testing@0.2.1
  - @unframework.dev/visual@0.2.1
  - @unframework.dev/cli@0.1.2

## 0.2.0

### Minor Changes

- fc310cc: Add `vite` and `liveFonts` to `unframework.config.ts`, so a design system styled through an engine's Vite plugin, like Styleframe's, runs `unframework test`, `unframework visual` and `unframework preview` with no wrapper, where every `virtual:` import the engine serves failed to resolve before. `vite` is a function that each browser, server render and preview server calls with its `{ target, mode }`: its plugins are listed before Unframework's, every other key, like `optimizeDeps.include`, merges into the server's own config, the keys a server owns, like `root` or `server.host`, are refused, and Angular's compile declares every `virtual:` module itself, so a project needs no type file. `liveFonts` lists the font families a live capture may draw text in besides the bundled Inter, while a comparison with baselines still takes Inter alone. `@unframework.dev/testing/config` exports `withProjectVite`, `projectPlugins` and `passThroughDeclarations`, `@unframework.dev/compiler` exports `DEFAULT_PASS_THROUGH`, and `@uxfront/unframework/config` exports the types `ProjectViteConfig`, `ViteContext`, `ViteMode` and `VitePluginOption`.

### Patch Changes

- Updated dependencies [fc310cc]
  - @unframework.dev/compiler@0.2.0
  - @unframework.dev/testing@0.2.0
  - @unframework.dev/visual@0.2.0
  - @unframework.dev/cli@0.1.1

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/cli@0.1.0
  - @unframework.dev/compiler@0.1.0
  - @unframework.dev/testing@0.1.0
  - @unframework.dev/visual@0.1.0
