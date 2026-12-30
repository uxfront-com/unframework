# @unframework.dev/target-vue

## 0.6.3

### Patch Changes

- @unframework.dev/codegen@0.11.1

## 0.6.2

### Patch Changes

- 1d8c8ef: Write a model's array or object default as a function in Vue's output, so it type-checks. Before, `defineModel<string[]>("selected", { default: [] })` kept `default: []`, which `vue-tsc` rejects, since Vue's types only take an array or an object from a function that returns it. Now the output has `default: () => []`, or `default: () => ({ from: 1 })` for an object, and each instance of the component starts with its own copy. Strings, numbers, booleans and `null` stay as you wrote them, and so do the defaults of props.
- Updated dependencies [4d65fac]
  - @unframework.dev/codegen@0.11.0

## 0.6.1

### Patch Changes

- Updated dependencies [3a33bab]
  - @unframework.dev/codegen@0.10.0

## 0.6.0

### Minor Changes

- 2affc67: Run the Vue type check on TypeScript 7.1 through Vue's own `@vue/content-mapper`. The `typecheck` of `toolchain`, which `@unframework.dev/target-vue/toolchain` exports, ran `vue-tsc` before. Now it runs `tsc --runExternalCode`, which takes about a third of the time, and rejects a number input whose model is typed `number` alone, since clearing the field writes `""`. Compiled components and `unframework build --package` don't change, and the packager still uses `vue-tsc`. **Breaking:** a project that calls `typecheck` has to install TypeScript 7.1 as `@typescript/native` (`npm:typescript@7.1.2`) and `@vue/content-mapper` (`4.0.0-alpha.16`), and add `"contentMappers": [{ "package": "@vue/content-mapper" }]` to its `tsconfig.json`.

### Patch Changes

- Updated dependencies [2e00a20]
  - @unframework.dev/codegen@0.9.1

## 0.5.2

### Patch Changes

- 2bb1180: Stop a Vue component from throwing when an inline handler on a child component reads a client global, as in `<Saver onSave={() => setTimeout(() => record("saved"), 0)} />`. The Vue output used to write that handler into the template, where Vue reads `setTimeout` from the component and throws `TypeError: _ctx.setTimeout is not a function`, so the timer never started. Now the handler moves to a script function the template names (`@save="onSave"`), with its parameter typed from the child's `defineEmits`, as a handler on an element already did. The same holds for a native listener passed to a component, like `onClick`. A handler the template can run stays in the template as before.

## 0.5.1

### Patch Changes

- Updated dependencies [1805eb9]
- Updated dependencies [616ecda]
  - @unframework.dev/ir@0.10.0
  - @unframework.dev/codegen@0.9.0

## 0.5.0

### Minor Changes

- 9b01bce: Accept `popover`, `popovertarget` and `popovertargetaction` in a template, static or bound, on an element or on a component that passes them to its root. Each one was UF1002 on every target, since Vue's element types don't declare them, so a component could only set them from script once mounted. Now the server's markup holds them, and a button opens its popover before any script loads. `jsx-runtime` types them: `popover` takes `"auto"` or `"manual"` on every HTML element, and `popovertarget` and `popovertargetaction` go on a `<button>` or an `<input>`. They leave `UNDECLARED_ATTRIBUTES`. The Vue target writes them as an object, `v-bind="{ popover: 'auto' }"`, so its output type-checks with Vue's types as published. A Vue template of your own that writes `popovertarget` on a compiled component still fails vue-tsc under `strictTemplates`, until Vue declares it.

### Patch Changes

- Updated dependencies [9b01bce]
  - @unframework.dev/ir@0.9.0
  - @unframework.dev/codegen@0.8.0

## 0.4.2

### Patch Changes

- c5bfa1a: Import a child component from a package in place of its output files. The config's new `imports` field maps a glob of `.uf.tsx` files, relative to `srcDir`, to a package specifier, in which `{target}` becomes the target's id, like `{ "headless/*.uf.tsx": "@inkline/{target}" }`. Every target imports the child's components, keys and types from the package by their own names, a default import included, and Angular imports the child's slot directives from it too. The compiler still reads the child's API from its source, and the build leaves the mapped modules' outputs out of the tree and the barrel. `unframework build --config <file>` loads another config file, so one project can build both outputs. `compile()` takes the mapping as `childPackage`, and `ModuleImport` has a new `package` field.
- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/codegen@0.7.0
  - @unframework.dev/ir@0.8.0

## 0.4.1

### Patch Changes

- Updated dependencies [c729446]
- Updated dependencies [a241d54]
  - @unframework.dev/ir@0.7.0
  - @unframework.dev/codegen@0.6.1

## 0.4.0

### Minor Changes

- 650f63a: Spread the props' rest on one child component (ADR-0136). A component with `defineOptions({ inheritAttrs: false })` can write `<Control {...rest} />`, and a consumer's attributes, listeners and ref land on the child's fallthrough element, while its `class` and `style` stay on the root. The rest may also sit in a slot's fill the child renders once at most, for an element or a component.

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/codegen@0.6.0

## 0.3.2

### Patch Changes

- e1066c6: Keep the READMEs that npm shows in the shared docs format. `@uxfront/unframework`'s uses American spelling, the targets' split their longest paragraphs in two, and `@unframework.dev/cli`'s writes each command's heading in code formatting. Every anchor and every fact stays the same.
- @unframework.dev/codegen@0.5.1

## 0.3.1

### Patch Changes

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

## 0.3.0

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
- Updated dependencies [f29ccaa]
- Updated dependencies [487bad7]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/codegen@0.4.0

## 0.2.2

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
