# @unframework.dev/unplugin

## 0.4.19

### Patch Changes

- @unframework.dev/compiler@0.7.5

## 0.4.18

### Patch Changes

- Updated dependencies [e8e4411]
  - @unframework.dev/diagnostics@0.9.1
  - @unframework.dev/codegen@0.11.1
  - @unframework.dev/compiler@0.7.4

## 0.4.17

### Patch Changes

- @unframework.dev/compiler@0.7.3

## 0.4.16

### Patch Changes

- @unframework.dev/compiler@0.7.2

## 0.4.15

### Patch Changes

- Updated dependencies [e1419e2]
  - @unframework.dev/compiler@0.7.1

## 0.4.14

### Patch Changes

- 4d65fac: Read and parse each file once in a one-off `vite build`. Before, the plugin read every file a component reaches again on each request for it, and the compiler parsed a shared `.ts` module again for every component that imports it. Qwik builds slowed down the most, since Qwik splits each component into many modules. Now a one-off build compares each file with the disk once, and `createProject` keeps what each shared module imports until its text changes. The output stays the same. A one-off build may now miss an edit made to a source file while it runs, and the next build sees it. Dev servers, Vitest and watch builds still check for edits on every request.
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
  - @unframework.dev/codegen@0.11.0
  - @unframework.dev/compiler@0.7.0

## 0.4.13

### Patch Changes

- dbd6d3e: Build a large project's static preview several times faster. Before, `unframework preview build` compiled each example again every time it read it, and analyzed the same child components again for every module that used them, so each component you added made the others slower to build. Now each example is rewritten once and each child is analyzed once. The site it writes stays the same. `createProject` now keeps what it read of a file until you call `update` with that file. `createFileResolver` takes a new option, `immutable`, for files that don't change while you use the resolver. With it, each file is read once. `unframework preview` now stops with the system's error on an example file it may not read. Before, it listed the example with no controls. The syntactic type oracle also tries a file again after a read that failed.
- Updated dependencies [dbd6d3e]
  - @unframework.dev/compiler@0.6.0
  - @unframework.dev/codegen@0.10.0

## 0.4.12

### Patch Changes

- Updated dependencies [154d3d0]
- Updated dependencies [3a33bab]
  - @unframework.dev/diagnostics@0.9.0
  - @unframework.dev/codegen@0.10.0
  - @unframework.dev/compiler@0.5.6

## 0.4.11

### Patch Changes

- Updated dependencies [2e00a20]
  - @unframework.dev/codegen@0.9.1
  - @unframework.dev/compiler@0.5.5

## 0.4.10

### Patch Changes

- @unframework.dev/compiler@0.5.4

## 0.4.9

### Patch Changes

- @unframework.dev/compiler@0.5.3

## 0.4.8

### Patch Changes

- Updated dependencies [1805eb9]
- Updated dependencies [616ecda]
  - @unframework.dev/codegen@0.9.0
  - @unframework.dev/compiler@0.5.2

## 0.4.7

### Patch Changes

- Updated dependencies [9b01bce]
  - @unframework.dev/codegen@0.8.0
  - @unframework.dev/diagnostics@0.8.0
  - @unframework.dev/compiler@0.5.1

## 0.4.6

### Patch Changes

- Updated dependencies [c143ad2]
- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/diagnostics@0.7.2
  - @unframework.dev/compiler@0.5.0
  - @unframework.dev/codegen@0.7.0

## 0.4.5

### Patch Changes

- Updated dependencies [c956682]
- Updated dependencies [5daf38c]
  - @unframework.dev/diagnostics@0.7.1
  - @unframework.dev/codegen@0.6.1
  - @unframework.dev/compiler@0.4.5

## 0.4.4

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/codegen@0.6.0
  - @unframework.dev/diagnostics@0.7.0
  - @unframework.dev/compiler@0.4.4

## 0.4.3

### Patch Changes

- Updated dependencies [e44f1d7]
- Updated dependencies [e44f1d7]
  - @unframework.dev/diagnostics@0.6.1
  - @unframework.dev/codegen@0.5.1
  - @unframework.dev/compiler@0.4.3

## 0.4.2

### Patch Changes

- 666284a: Update `csstype` to 3.2.4 in `@uxfront/unframework`, `magic-string` to 1.4.5 in `@unframework.dev/codegen` and `@unframework.dev/unplugin`, and `parse5` to 8.1.1 in `@unframework.dev/testing`. The new ranges are `^3.2.4`, `^1.4.5` and `^8.1.1`.
- 666284a: Update the compiler's toolchain: `vite` 8.3.8, `rolldown` 1.3.3, `unplugin` 3.7.0, `astro` 7.4.13, `oxc-parser`, `oxc-codegen` and `@oxc-project/types` 0.160.0, and `@typescript-eslint/scope-manager` 8.74.0. `@unframework.dev/codegen` takes the oxc packages and the `vite` peer, `@unframework.dev/parser` and `@unframework.dev/type-oracle` take `oxc-parser`, `@unframework.dev/analyzer` takes the scope manager, `@unframework.dev/unplugin` takes `unplugin` and the `vite` and `astro` peers, and `@unframework.dev/visual` takes the `vite` peer. The compiled output doesn't change.

  Since oxc 0.155, oxc's JSX decodes a surrogate reference as Babel and esbuild do, so the analyser now reads them the same way (ADR-0127). A surrogate pair written as two references, like `&#xD83D;&#xDE00;`, reads as 😀 with no diagnostic. A lone one, like `&#xD83D;`, is UF3010, as a raw lone surrogate already was, instead of UF3009.

- Updated dependencies [5b03f5d]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [4d4b2c9]
- Updated dependencies [6bf7b6f]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [1d67ac9]
  - @unframework.dev/codegen@0.5.0
  - @unframework.dev/diagnostics@0.6.0
  - @unframework.dev/parser@0.1.2
  - @unframework.dev/compiler@0.4.2

## 0.4.1

### Patch Changes

- @unframework.dev/compiler@0.4.1

## 0.4.0

### Minor Changes

- 18cd60b: Angular shares its helpers in `_unframework/` (ADR-0121). `ScopeAttributes`, `TextCaret`, `TrustedHtmlPipe`, `styleObject`, the model helpers, `queueHook` and one directive per listener event and option are modules of their own, which every component imports and lists in its `imports`. `Transition` and `TransitionRegion` stay inline, because `inject` finds a region across component hosts. `api.getCompiled` in the unplugin now also gives a shared helper module's text, so Angular's ngtsc reads each one and compiles it ahead of time.
- f29ccaa: A shared helper module's id in the unplugin now names its target: `<helper root>/_unframework/<target>/<file>`. Two plugins for different targets in one Vite server, like React and Solid islands in one Astro app, no longer share one module where both emit a helper of one name, such as `cx.ts`. Outputs still import `_unframework/<file>`, and `api.getCompiled` takes that path or the new id. Angular's ngtsc step and Astro's render server read the new ids.

  Angular shares its `Fallthrough` directive in `_unframework/` (ADR-0121), with the types of its listeners' record in `Listeners.ts`: `Listeners`, and `SvgListeners` for an SVG element. Each component that takes what its consumer passes imports them, the types with `import type`.

  `lintWithEslint` in `@unframework.dev/codegen/toolchain-node` sends ESLint its request on standard input, not as one command-line argument. A large file list no longer fails with `spawn E2BIG` on Linux.

- 487bad7: Helpers live in shared modules (ADR-0121). A target puts each helper it emits for a missing primitive through `EmitContext.helper` into one module per helper, `_unframework/<file>` at the root of the output tree, which every output imports. React shares its helpers this way, so a tree holds each once. `compile()` now returns the helper modules beside the components, lists their paths in `CompileResult.helpers`, and takes a `helperRoot` option. A caller that writes only the component files must write the helper modules too. The CLI writes each once per tree, `--package` carries them, and the unplugin loads each from one virtual id per graph, with a `helperRoot` option. UF1104 also covers a shared module that would take a helper module's place.

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [03b6dab]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [f29ccaa]
- Updated dependencies [487bad7]
  - @unframework.dev/diagnostics@0.5.0
  - @unframework.dev/codegen@0.4.0
  - @unframework.dev/compiler@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [348db69]
  - @unframework.dev/codegen@0.3.0
  - @unframework.dev/diagnostics@0.4.0
  - @unframework.dev/compiler@0.3.2

## 0.3.0

### Minor Changes

- 60248fb: Add controls to an example in `unframework preview` and in a static preview. Selecting an example used to leave the controls panel empty, and now it shows a group for each component the example renders: a value reaches every instance that doesn't set the prop itself, so a colours example can toggle `disabled` and keep each button's colour. The preview rewrites the example for its own servers only, so `unframework visual` and the tests render it as written. It does so through the unframework plugin's new `transformSource` option, which gives the text to compile for a `.uf.tsx` or `.uf.ts` file in place of the one on disk.

### Patch Changes

- f4f2374: Serve a module's children without waiting on other files' compiles. When a module loads, the plugin now also compiles the `.uf.tsx` and `.uf.ts` files it imports, and theirs, so they are ready before anything requests them. A request for a file whose compile is still current no longer waits behind the compiles of unrelated files. On a busy dev server, Qwik's first render of a component with children took tens of seconds, because each of its segments waited in that line to resolve its imports.
- Updated dependencies [90d0393]
  - @unframework.dev/diagnostics@0.3.1
  - @unframework.dev/codegen@0.2.1
  - @unframework.dev/compiler@0.3.1

## 0.2.0

### Minor Changes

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
  - @unframework.dev/codegen@0.2.0
  - @unframework.dev/diagnostics@0.3.0
  - @unframework.dev/compiler@0.3.0

## 0.1.4

### Patch Changes

- Updated dependencies [58736dd]
  - @unframework.dev/diagnostics@0.2.0
  - @unframework.dev/codegen@0.1.3
  - @unframework.dev/compiler@0.2.3

## 0.1.3

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/codegen@0.1.2
  - @unframework.dev/compiler@0.2.2
  - @unframework.dev/diagnostics@0.1.1
  - @unframework.dev/parser@0.1.1

## 0.1.2

### Patch Changes

- Updated dependencies [51da760]
  - @unframework.dev/codegen@0.1.1
  - @unframework.dev/compiler@0.2.1

## 0.1.1

### Patch Changes

- Updated dependencies [fc310cc]
  - @unframework.dev/compiler@0.2.0

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/codegen@0.1.0
  - @unframework.dev/compiler@0.1.0
  - @unframework.dev/diagnostics@0.1.0
  - @unframework.dev/parser@0.1.0
