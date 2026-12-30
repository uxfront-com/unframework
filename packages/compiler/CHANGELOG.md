# @unframework.dev/compiler

## 0.7.5

### Patch Changes

- Updated dependencies [d2a29c9]
  - @unframework.dev/target-solid@0.7.8
  - @unframework.dev/target-solid2@0.6.9

## 0.7.4

### Patch Changes

- Updated dependencies [e8e4411]
  - @unframework.dev/diagnostics@0.9.1
  - @unframework.dev/analyzer@0.10.3
  - @unframework.dev/codegen@0.11.1
  - @unframework.dev/target-angular@0.8.5
  - @unframework.dev/target-astro@0.8.2
  - @unframework.dev/target-qwik@0.8.5
  - @unframework.dev/target-react@0.8.6
  - @unframework.dev/target-solid@0.7.7
  - @unframework.dev/target-solid2@0.6.8
  - @unframework.dev/target-svelte@0.8.3
  - @unframework.dev/target-vue@0.6.3

## 0.7.3

### Patch Changes

- Updated dependencies [62f0826]
- Updated dependencies [dcb2fb8]
- Updated dependencies [e7eb66f]
  - @unframework.dev/target-qwik@0.8.4
  - @unframework.dev/target-solid@0.7.6
  - @unframework.dev/target-solid2@0.6.7

## 0.7.2

### Patch Changes

- Updated dependencies [6083292]
  - @unframework.dev/target-svelte@0.8.2

## 0.7.1

### Patch Changes

- e1419e2: Read the index of a preview you reference by URL each time the composed page loads. Before, `unframework preview build` wrote it into the page, so a new example in a reference didn't show until you built the composed page again. Now it shows on the next load, and a reference that was down during the build shows once it's up. The referenced host has to send `Access-Control-Allow-Origin` with `preview.json`, and the build warns when it doesn't. Any page can now show your preview's examples as written, and `preview.shells` is what lets a page set controls and show components. `PreviewIndex` gains an optional `unlisted`, and `buildPreview` also returns `warnings`. References by path work as before. **Breaking:** a reference on another origin no longer shows until its host sends that header for `preview.json`, so add it before you publish a page built with this version. The Astro frame of a reference built with 0.11.0 is left out until you build that preview again, since it could show another example.

## 0.7.0

### Minor Changes

- 4d65fac: Build several targets at once in `unframework preview build`, each in a process of its own. Before, the targets built one after another, so a preview of seven frameworks waited for each in turn. Now as many build at once as your machine has cores, and `--concurrency <n>` or `preview.concurrency` in `unframework.config.ts` sets another number. Every line a target prints starts with its name, like `[react]`, and when one fails, the build stops the others and the error names it. A build needs more memory this way, so lower the number if your machine runs out. With `1`, the targets build one after another as before, and their lines have no name in front. `buildPreview` takes `concurrency`, and `PreviewConfig` and `ResolvedPreviewConfig` have it too.
- 4d65fac: Add references to `unframework preview build`, so one preview can show others you've already built, with none of their targets built again. Before, a preview of every target had to build each one from source, even when CI had just built them one by one. Now you name built previews by URL or path in `preview.references`, or with `--reference <name>=<url or path>`, and `--references-only` writes the page alone. Every built preview publishes a `preview.json` index for this. A preview referenced by URL lists the origins that may show it in `preview.shells`, and answers only its own origin by default. `buildPreview` takes `references` and `referencesOnly` and also returns `references` and `unavailable`, `@unframework.dev/visual` exports the `PreviewIndex` and `UnavailableReference` types, and `@unframework.dev/compiler` exports `previewReferences` and the `PreviewConfig`, `PreviewReference` and `ResolvedPreviewConfig` types.

### Patch Changes

- 4d65fac: Read and parse each file once in a one-off `vite build`. Before, the plugin read every file a component reaches again on each request for it, and the compiler parsed a shared `.ts` module again for every component that imports it. Qwik builds slowed down the most, since Qwik splits each component into many modules. Now a one-off build compares each file with the disk once, and `createProject` keeps what each shared module imports until its text changes. The output stays the same. A one-off build may now miss an edit made to a source file while it runs, and the next build sees it. Dev servers, Vitest and watch builds still check for edits on every request.
- Updated dependencies [4d65fac]
- Updated dependencies [1d8c8ef]
  - @unframework.dev/codegen@0.11.0
  - @unframework.dev/target-astro@0.8.1
  - @unframework.dev/target-vue@0.6.2
  - @unframework.dev/target-angular@0.8.4
  - @unframework.dev/target-qwik@0.8.3
  - @unframework.dev/target-react@0.8.5
  - @unframework.dev/target-solid@0.7.5
  - @unframework.dev/target-solid2@0.6.6
  - @unframework.dev/target-svelte@0.8.1

## 0.6.0

### Minor Changes

- dbd6d3e: Build a large project's static preview several times faster. Before, `unframework preview build` compiled each example again every time it read it, and analyzed the same child components again for every module that used them, so each component you added made the others slower to build. Now each example is rewritten once and each child is analyzed once. The site it writes stays the same. `createProject` now keeps what it read of a file until you call `update` with that file. `createFileResolver` takes a new option, `immutable`, for files that don't change while you use the resolver. With it, each file is read once. `unframework preview` now stops with the system's error on an example file it may not read. Before, it listed the example with no controls. The syntactic type oracle also tries a file again after a read that failed.

### Patch Changes

- Updated dependencies [dbd6d3e]
  - @unframework.dev/type-oracle@0.3.1
  - @unframework.dev/analyzer@0.10.2
  - @unframework.dev/codegen@0.10.0

## 0.5.6

### Patch Changes

- Updated dependencies [154d3d0]
- Updated dependencies [3a33bab]
  - @unframework.dev/diagnostics@0.9.0
  - @unframework.dev/codegen@0.10.0
  - @unframework.dev/target-svelte@0.8.0
  - @unframework.dev/target-astro@0.8.0
  - @unframework.dev/analyzer@0.10.1
  - @unframework.dev/target-angular@0.8.3
  - @unframework.dev/target-qwik@0.8.2
  - @unframework.dev/target-react@0.8.4
  - @unframework.dev/target-solid@0.7.4
  - @unframework.dev/target-solid2@0.6.5
  - @unframework.dev/target-vue@0.6.1

## 0.5.5

### Patch Changes

- Updated dependencies [f19d74f]
- Updated dependencies [bf20e49]
- Updated dependencies [2e00a20]
- Updated dependencies [2affc67]
  - @unframework.dev/target-qwik@0.8.1
  - @unframework.dev/target-solid@0.7.3
  - @unframework.dev/codegen@0.9.1
  - @unframework.dev/target-solid2@0.6.4
  - @unframework.dev/target-angular@0.8.2
  - @unframework.dev/target-vue@0.6.0
  - @unframework.dev/target-astro@0.7.3
  - @unframework.dev/target-react@0.8.3
  - @unframework.dev/target-svelte@0.7.2

## 0.5.4

### Patch Changes

- Updated dependencies [0b68ede]
  - @unframework.dev/target-solid2@0.6.3

## 0.5.3

### Patch Changes

- Updated dependencies [d03b732]
- Updated dependencies [2bb1180]
- Updated dependencies [d03b732]
- Updated dependencies [6c5ffd6]
  - @unframework.dev/target-angular@0.8.1
  - @unframework.dev/target-vue@0.5.2
  - @unframework.dev/target-qwik@0.8.0

## 0.5.2

### Patch Changes

- Updated dependencies [7444808]
- Updated dependencies [1805eb9]
- Updated dependencies [616ecda]
- Updated dependencies [79754ac]
- Updated dependencies [a0d23e5]
- Updated dependencies [f017b24]
- Updated dependencies [854794b]
  - @unframework.dev/target-angular@0.8.0
  - @unframework.dev/ir@0.10.0
  - @unframework.dev/analyzer@0.10.0
  - @unframework.dev/codegen@0.9.0
  - @unframework.dev/target-qwik@0.7.2
  - @unframework.dev/target-react@0.8.2
  - @unframework.dev/target-astro@0.7.2
  - @unframework.dev/target-solid@0.7.2
  - @unframework.dev/target-solid2@0.6.2
  - @unframework.dev/target-svelte@0.7.1
  - @unframework.dev/target-vue@0.5.1

## 0.5.1

### Patch Changes

- Updated dependencies [fd6bd83]
- Updated dependencies [f5f5215]
- Updated dependencies [9b01bce]
- Updated dependencies [7354d65]
- Updated dependencies [2ed1865]
- Updated dependencies [e9f1bd3]
- Updated dependencies [32b135d]
- Updated dependencies [d0cfc67]
  - @unframework.dev/target-react@0.8.1
  - @unframework.dev/target-solid2@0.6.1
  - @unframework.dev/target-angular@0.7.1
  - @unframework.dev/target-qwik@0.7.1
  - @unframework.dev/ir@0.9.0
  - @unframework.dev/analyzer@0.9.0
  - @unframework.dev/codegen@0.8.0
  - @unframework.dev/target-vue@0.5.0
  - @unframework.dev/diagnostics@0.8.0
  - @unframework.dev/target-solid@0.7.1
  - @unframework.dev/target-svelte@0.7.0
  - @unframework.dev/target-astro@0.7.1

## 0.5.0

### Minor Changes

- c5bfa1a: Import a child component from a package in place of its output files. The config's new `imports` field maps a glob of `.uf.tsx` files, relative to `srcDir`, to a package specifier, in which `{target}` becomes the target's id, like `{ "headless/*.uf.tsx": "@inkline/{target}" }`. Every target imports the child's components, keys and types from the package by their own names, a default import included, and Angular imports the child's slot directives from it too. The compiler still reads the child's API from its source, and the build leaves the mapped modules' outputs out of the tree and the barrel. `unframework build --config <file>` loads another config file, so one project can build both outputs. `compile()` takes the mapping as `childPackage`, and `ModuleImport` has a new `package` field.

### Patch Changes

- Updated dependencies [c143ad2]
- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/target-astro@0.7.0
  - @unframework.dev/diagnostics@0.7.2
  - @unframework.dev/codegen@0.7.0
  - @unframework.dev/ir@0.8.0
  - @unframework.dev/target-vue@0.4.2
  - @unframework.dev/target-svelte@0.6.2
  - @unframework.dev/target-angular@0.7.0
  - @unframework.dev/target-qwik@0.7.0
  - @unframework.dev/analyzer@0.8.0
  - @unframework.dev/target-react@0.8.0
  - @unframework.dev/target-solid@0.7.0
  - @unframework.dev/target-solid2@0.6.0

## 0.4.5

### Patch Changes

- Updated dependencies [c956682]
- Updated dependencies [c729446]
- Updated dependencies [e05f548]
- Updated dependencies [a241d54]
- Updated dependencies [5daf38c]
  - @unframework.dev/diagnostics@0.7.1
  - @unframework.dev/ir@0.7.0
  - @unframework.dev/type-oracle@0.3.0
  - @unframework.dev/analyzer@0.7.0
  - @unframework.dev/target-qwik@0.6.1
  - @unframework.dev/target-react@0.7.0
  - @unframework.dev/codegen@0.6.1
  - @unframework.dev/target-angular@0.6.1
  - @unframework.dev/target-astro@0.6.1
  - @unframework.dev/target-solid@0.6.1
  - @unframework.dev/target-solid2@0.5.1
  - @unframework.dev/target-svelte@0.6.1
  - @unframework.dev/target-vue@0.4.1

## 0.4.4

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/analyzer@0.6.0
  - @unframework.dev/codegen@0.6.0
  - @unframework.dev/diagnostics@0.7.0
  - @unframework.dev/target-react@0.6.0
  - @unframework.dev/target-vue@0.4.0
  - @unframework.dev/target-svelte@0.6.0
  - @unframework.dev/target-solid@0.6.0
  - @unframework.dev/target-solid2@0.5.0
  - @unframework.dev/target-angular@0.6.0
  - @unframework.dev/target-qwik@0.6.0
  - @unframework.dev/target-astro@0.6.0

## 0.4.3

### Patch Changes

- Updated dependencies [e44f1d7]
- Updated dependencies [e1066c6]
- Updated dependencies [e44f1d7]
  - @unframework.dev/diagnostics@0.6.1
  - @unframework.dev/target-angular@0.5.1
  - @unframework.dev/target-astro@0.5.1
  - @unframework.dev/target-qwik@0.5.1
  - @unframework.dev/target-react@0.5.1
  - @unframework.dev/target-solid@0.5.1
  - @unframework.dev/target-svelte@0.5.1
  - @unframework.dev/target-vue@0.3.2
  - @unframework.dev/analyzer@0.5.1
  - @unframework.dev/codegen@0.5.1
  - @unframework.dev/target-solid2@0.4.1

## 0.4.2

### Patch Changes

- Updated dependencies [5b03f5d]
- Updated dependencies [3b65d8c]
- Updated dependencies [5b03f5d]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [4d4b2c9]
- Updated dependencies [fbd7ba2]
- Updated dependencies [6bf7b6f]
- Updated dependencies [5b03f5d]
- Updated dependencies [666284a]
- Updated dependencies [6c8556b]
- Updated dependencies [666284a]
- Updated dependencies [1d67ac9]
  - @unframework.dev/target-angular@0.5.0
  - @unframework.dev/ir@0.5.0
  - @unframework.dev/analyzer@0.5.0
  - @unframework.dev/codegen@0.5.0
  - @unframework.dev/target-qwik@0.5.0
  - @unframework.dev/diagnostics@0.6.0
  - @unframework.dev/target-astro@0.5.0
  - @unframework.dev/target-react@0.5.0
  - @unframework.dev/target-solid@0.5.0
  - @unframework.dev/target-solid2@0.4.0
  - @unframework.dev/target-svelte@0.5.0
  - @unframework.dev/parser@0.1.2
  - @unframework.dev/type-oracle@0.2.1
  - @unframework.dev/target-vue@0.3.1

## 0.4.1

### Patch Changes

- Updated dependencies [dd73170]
- Updated dependencies [d3925a2]
  - @unframework.dev/target-astro@0.4.1
  - @unframework.dev/target-angular@0.4.1

## 0.4.0

### Minor Changes

- bde7690: Add `isDev`, for code that runs only in a development build. Import it from `@uxfront/unframework` and write `if (isDev) { … }` at the top of the setup or in client code, to warn a component's author without shipping the warning: `if (isDev) { if (!label) console.warn("IconButton has no accessible name."); }`. Each target writes its framework's own check, which a production build drops: `process.env.NODE_ENV !== "production"` on React, Vue and Svelte, `isDev` from `solid-js/web`, `@solidjs/web` or `@qwik.dev/core/build` on Solid, Solid 2 and Qwik, `ngDevMode` on Angular and `import.meta.env.DEV` on Astro. Any other read of `isDev` is the new error UF2040. A React, Vue or Svelte server reads `process.env.NODE_ENV` as it runs, so start a production server with `NODE_ENV=production`.

  `ToolchainContext` takes an optional `mode`, `"production"` or `"development"`, which Qwik's `frameworkEmit` reads.

- bde7690: Pass a consumer's attributes, listeners and ref through to a component's root on every target. An attribute or a DOM listener a component doesn't declare now lands on its root element, or passes on to its root component, where it used to be UF3035 or UF3036: `<SaveButton id="save" aria-describedby="hint" type="submit" onFocus={track} />`. The consumer's value wins over the root's own, and `class` and `style` merge as before. A `ref` on a component that doesn't call `defineExpose` holds its root element, typed as that element: `useTemplateRef<HTMLButtonElement>()`. To put what a consumer passes on another element, set `defineOptions({ inheritAttrs: false })` and spread the props' rest on it, `function Field({ label, ...rest }: FieldProps)` with `<input {...rest} />`.

  Each target writes it its own way, which ADR-0118 records. Two changes to what the outputs declare:

  - React's `<Name>Attributes` is now a type alias of the root element's props, without the component's own.
  - Angular reserves `ufAttributes`, `ufListeners` and `ufElement` as prop names (UF2003), since a component that takes fallthrough declares them. A hand-written Angular consumer passes an attribute in `[ufAttributes]`, since one written on the host stays on the host.

- 487bad7: Helpers live in shared modules (ADR-0121). A target puts each helper it emits for a missing primitive through `EmitContext.helper` into one module per helper, `_unframework/<file>` at the root of the output tree, which every output imports. React shares its helpers this way, so a tree holds each once. `compile()` now returns the helper modules beside the components, lists their paths in `CompileResult.helpers`, and takes a `helperRoot` option. A caller that writes only the component files must write the helper modules too. The CLI writes each once per tree, `--package` carries them, and the unplugin loads each from one virtual id per graph, with a `helperRoot` option. UF1104 also covers a shared module that would take a helper module's place.

### Patch Changes

- bde7690: Read each file once while a compile, an update, a `resolve()` or a `resolve.cycle()` is in flight. A project read a file again for every path that reached it: as a child, in each import cycle search and in the compile itself, so a page with five imports in cycles read some files seven times. Each file's text is now kept until the work in flight ends, so `readFile` runs once per file, a slow disk costs one wait per file, and one compile sees one version of each file. The next compile or update reads the files again.
- Updated dependencies [bde7690]
- Updated dependencies [03b6dab]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [18cd60b]
- Updated dependencies [f29ccaa]
- Updated dependencies [3c69c42]
- Updated dependencies [487bad7]
- Updated dependencies [0932da7]
- Updated dependencies [d051eaa]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/diagnostics@0.5.0
  - @unframework.dev/analyzer@0.4.0
  - @unframework.dev/codegen@0.4.0
  - @unframework.dev/target-react@0.4.0
  - @unframework.dev/target-vue@0.3.0
  - @unframework.dev/target-svelte@0.4.0
  - @unframework.dev/target-solid@0.4.0
  - @unframework.dev/target-solid2@0.3.0
  - @unframework.dev/target-angular@0.4.0
  - @unframework.dev/target-qwik@0.4.0
  - @unframework.dev/target-astro@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies [348db69]
  - @unframework.dev/ir@0.3.0
  - @unframework.dev/analyzer@0.3.0
  - @unframework.dev/codegen@0.3.0
  - @unframework.dev/diagnostics@0.4.0
  - @unframework.dev/target-react@0.3.0
  - @unframework.dev/target-svelte@0.3.0
  - @unframework.dev/target-solid@0.3.0
  - @unframework.dev/target-solid2@0.2.0
  - @unframework.dev/target-angular@0.3.0
  - @unframework.dev/target-qwik@0.3.0
  - @unframework.dev/target-astro@0.3.0
  - @unframework.dev/target-vue@0.2.2

## 0.3.1

### Patch Changes

- Updated dependencies [90d0393]
  - @unframework.dev/diagnostics@0.3.1
  - @unframework.dev/analyzer@0.2.1
  - @unframework.dev/codegen@0.2.1
  - @unframework.dev/target-angular@0.2.1
  - @unframework.dev/target-astro@0.2.1
  - @unframework.dev/target-qwik@0.2.1
  - @unframework.dev/target-react@0.2.1
  - @unframework.dev/target-solid@0.2.1
  - @unframework.dev/target-solid2@0.1.1
  - @unframework.dev/target-svelte@0.2.1
  - @unframework.dev/target-vue@0.2.1

## 0.3.0

### Minor Changes

- de1d9d0: Check a directive's value against its type under the tsgo type oracle. TypeScript doesn't type a dashed JSX attribute, so `v-focus-trap={1}` type-checks where `vFocusTrap` takes `boolean`. With `typeOracle: "tsgo"`, the compiler now types each value where it is written, narrowed by its branch, and reports one of another type as UF6007, `directive-value-type`.

  The value takes the directive's type as its context, as in an assignment, so a template literal or a generic call is typed as the directive needs. The default syntactic oracle checks no value.

  `TypeOracle` gains an optional `checkDirectiveValues` query, which the tsgo adapter answers in one call per module from the source the caller compiles. `createTsgoOracle` takes two new options: `include`, the files its checker's project holds, and `readFile`, how its syntactic layer reads a file.

- de1d9d0: Add directives, which package a behaviour an element takes, like a focus trap or a click outside. Declare one once with `defineDirective<T>({ mounted, updated, unmounted })` and apply it as `v-name={value}`. Its hooks run in the browser only, with a descendant's before its ancestor's, and `updated` runs only after a render that changes the value. Directives compile to all seven targets, and Astro renders the element without them.

  `.uf.ts` modules may now export directives beside their composables, and each compiles to one module per target. A directive outside the canonical form is UF2037, `v-name` with no directive of that name is UF3055, and a directive on a component or with a value built in place is UF3056.

- de1d9d0: Add `solid@2`, a target for Solid 2. A project opts in with `targets: ["solid@2"]`: `solid` and `solid@1` still mean Solid 1, and the default targets stay the seven. Its output, tree and package subpath are named `solid2`.

  A configuration, `compile()`, the bundler plugin and `unframework test`, `visual` and `preview` take a target's framework and major as well as its name, and a major that doesn't exist names `solid@2`. On Vite, the plugin tells Solid 1's plugin from Solid 2's by the `solid-js` the app installs. `build --package` writes a `./solid2` subpath compiled by Solid 2's compiler, and a package with both Solid targets takes either `solid-js` major as its peer.

  A project that installs both Solid majors keeps Solid 2 in a directory of its own and points `package.resolveFrom.solid2` at it.

### Patch Changes

- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
  - @unframework.dev/analyzer@0.2.0
  - @unframework.dev/codegen@0.2.0
  - @unframework.dev/diagnostics@0.3.0
  - @unframework.dev/ir@0.2.0
  - @unframework.dev/target-angular@0.2.0
  - @unframework.dev/target-astro@0.2.0
  - @unframework.dev/target-qwik@0.2.0
  - @unframework.dev/target-react@0.2.0
  - @unframework.dev/target-solid@0.2.0
  - @unframework.dev/target-svelte@0.2.0
  - @unframework.dev/target-vue@0.2.0
  - @unframework.dev/type-oracle@0.2.0
  - @unframework.dev/target-solid2@0.1.0

## 0.2.3

### Patch Changes

- Updated dependencies [58736dd]
  - @unframework.dev/diagnostics@0.2.0
  - @unframework.dev/analyzer@0.1.2
  - @unframework.dev/codegen@0.1.3
  - @unframework.dev/target-angular@0.1.3
  - @unframework.dev/target-astro@0.1.3
  - @unframework.dev/target-qwik@0.1.3
  - @unframework.dev/target-react@0.1.3
  - @unframework.dev/target-solid@0.1.3
  - @unframework.dev/target-svelte@0.1.3
  - @unframework.dev/target-vue@0.1.3

## 0.2.2

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/analyzer@0.1.1
  - @unframework.dev/codegen@0.1.2
  - @unframework.dev/diagnostics@0.1.1
  - @unframework.dev/ir@0.1.1
  - @unframework.dev/parser@0.1.1
  - @unframework.dev/target-angular@0.1.2
  - @unframework.dev/target-astro@0.1.2
  - @unframework.dev/target-qwik@0.1.2
  - @unframework.dev/target-react@0.1.2
  - @unframework.dev/target-solid@0.1.2
  - @unframework.dev/target-svelte@0.1.2
  - @unframework.dev/target-vue@0.1.2
  - @unframework.dev/type-oracle@0.1.1

## 0.2.1

### Patch Changes

- Updated dependencies [51da760]
  - @unframework.dev/codegen@0.1.1
  - @unframework.dev/target-angular@0.1.1
  - @unframework.dev/target-astro@0.1.1
  - @unframework.dev/target-qwik@0.1.1
  - @unframework.dev/target-react@0.1.1
  - @unframework.dev/target-solid@0.1.1
  - @unframework.dev/target-svelte@0.1.1
  - @unframework.dev/target-vue@0.1.1

## 0.2.0

### Minor Changes

- fc310cc: Add `vite` and `liveFonts` to `unframework.config.ts`, so a design system styled through an engine's Vite plugin, like Styleframe's, runs `unframework test`, `unframework visual` and `unframework preview` with no wrapper, where every `virtual:` import the engine serves failed to resolve before. `vite` is a function that each browser, server render and preview server calls with its `{ target, mode }`: its plugins are listed before Unframework's, every other key, like `optimizeDeps.include`, merges into the server's own config, the keys a server owns, like `root` or `server.host`, are refused, and Angular's compile declares every `virtual:` module itself, so a project needs no type file. `liveFonts` lists the font families a live capture may draw text in besides the bundled Inter, while a comparison with baselines still takes Inter alone. `@unframework.dev/testing/config` exports `withProjectVite`, `projectPlugins` and `passThroughDeclarations`, `@unframework.dev/compiler` exports `DEFAULT_PASS_THROUGH`, and `@uxfront/unframework/config` exports the types `ProjectViteConfig`, `ViteContext`, `ViteMode` and `VitePluginOption`.

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/analyzer@0.1.0
  - @unframework.dev/codegen@0.1.0
  - @unframework.dev/diagnostics@0.1.0
  - @unframework.dev/ir@0.1.0
  - @unframework.dev/parser@0.1.0
  - @unframework.dev/target-angular@0.1.0
  - @unframework.dev/target-astro@0.1.0
  - @unframework.dev/target-qwik@0.1.0
  - @unframework.dev/target-react@0.1.0
  - @unframework.dev/target-solid@0.1.0
  - @unframework.dev/target-svelte@0.1.0
  - @unframework.dev/target-vue@0.1.0
  - @unframework.dev/type-oracle@0.1.0
