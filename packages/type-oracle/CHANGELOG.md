# @unframework.dev/type-oracle

## 0.3.1

### Patch Changes

- dbd6d3e: Build a large project's static preview several times faster. Before, `unframework preview build` compiled each example again every time it read it, and analyzed the same child components again for every module that used them, so each component you added made the others slower to build. Now each example is rewritten once and each child is analyzed once. The site it writes stays the same. `createProject` now keeps what it read of a file until you call `update` with that file. `createFileResolver` takes a new option, `immutable`, for files that don't change while you use the resolver. With it, each file is read once. `unframework preview` now stops with the system's error on an example file it may not read. Before, it listed the example with no controls. The syntactic type oracle also tries a file again after a read that failed.

## 0.3.0

### Minor Changes

- c729446: Show each prop's real default in the preview's controls. `unframework preview` used to give every optional prop a "Default" choice. Now a control starts at the prop's default from the destructured props: selected in a choice, and the placeholder of a text or number field. A prop with no default it can read offers "Unset", and a control at its default sends nothing. A `@group <Name>` tag in a prop's doc comment files its control under that group. `ApiMember` gains an optional prop's `default` and its `group`, `ShapeMember` gains the member's doc comment as `doc`, and `PropControl` gains `default` and `group`, with `controlKit().controlFields` to lay the fields out by group.

## 0.2.1

### Patch Changes

- 666284a: Update the compiler's toolchain: `vite` 8.3.8, `rolldown` 1.3.3, `unplugin` 3.7.0, `astro` 7.4.13, `oxc-parser`, `oxc-codegen` and `@oxc-project/types` 0.160.0, and `@typescript-eslint/scope-manager` 8.74.0. `@unframework.dev/codegen` takes the oxc packages and the `vite` peer, `@unframework.dev/parser` and `@unframework.dev/type-oracle` take `oxc-parser`, `@unframework.dev/analyzer` takes the scope manager, `@unframework.dev/unplugin` takes `unplugin` and the `vite` and `astro` peers, and `@unframework.dev/visual` takes the `vite` peer. The compiled output doesn't change.

  Since oxc 0.155, oxc's JSX decodes a surrogate reference as Babel and esbuild do, so the analyser now reads them the same way (ADR-0127). A surrogate pair written as two references, like `&#xD83D;&#xDE00;`, reads as 😀 with no diagnostic. A lone one, like `&#xD83D;`, is UF3010, as a raw lone surrogate already was, instead of UF3009.

- 6c8556b: Move the `vitest` peer to 5.1.2, and the `@vitest/browser-playwright` peer of `@unframework.dev/testing` and `@unframework.dev/visual` to 5.1.2 too. Every project `defineTestConfig` builds, and so every project `unframework visual` runs, turns Vitest's module cache off (`fsModuleCache: false`): Vitest 5.1 turns it on by default, and its key leaves out `unframework.config.ts` and the compiler's version, so a run could test what an older compiler wrote. A toolchain that sets `test.fsModuleCache` now throws, as for any option `defineTestConfig` owns.

## 0.2.0

### Minor Changes

- de1d9d0: Check a directive's value against its type under the tsgo type oracle. TypeScript doesn't type a dashed JSX attribute, so `v-focus-trap={1}` type-checks where `vFocusTrap` takes `boolean`. With `typeOracle: "tsgo"`, the compiler now types each value where it is written, narrowed by its branch, and reports one of another type as UF6007, `directive-value-type`.

  The value takes the directive's type as its context, as in an assignment, so a template literal or a generic call is typed as the directive needs. The default syntactic oracle checks no value.

  `TypeOracle` gains an optional `checkDirectiveValues` query, which the tsgo adapter answers in one call per module from the source the caller compiles. `createTsgoOracle` takes two new options: `include`, the files its checker's project holds, and `readFile`, how its syntactic layer reads a file.

## 0.1.1

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.
