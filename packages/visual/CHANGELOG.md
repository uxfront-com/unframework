# @unframework.dev/visual

## 0.10.3

### Patch Changes

- Updated dependencies [782e5e3]
  - @unframework.dev/testing@0.5.1

## 0.10.2

### Patch Changes

- 408be02: Stop `unframework visual` from listing `UF3035` for props a component does declare. When an example failed for any reason, and a component it renders takes its props type from another file, the report put those false errors before the real one, and the terminal could cut the real one off. Now `checkExamples` reads the types a component imports, so the report gives only the errors the example has, and a misspelled prop is still `UF3035`. A project may now see `UF7011` for an example that declares props, where the false errors hid it: remove the props from the example, and pass the values to the components it renders.
- Updated dependencies [b200f86]
  - @unframework.dev/testing@0.5.0

## 0.10.1

### Patch Changes

- @unframework.dev/compiler@0.7.5
  - @unframework.dev/testing@0.4.10
  - @unframework.dev/unplugin@0.4.19

## 0.10.0

### Minor Changes

- e8e4411: Add the `@controls` tag to an example's doc comment, so a preview control can start at the value the example sets. Before, a prop that every instance of a component set got no control, and the panel listed it under "Set by the example", so a playground that had to open on a value other than the component's default couldn't switch that prop. Now `@controls Button.variant` gives that prop a control that opens on the example's value, reaches every instance and resets to that value. The example still renders as written until someone changes the control, so `unframework visual`, your tests and an embed with no controls show what they showed before. A name that can't apply is reported as UF7012 by `unframework preview` and `unframework preview build`, in the `diagnostics` of `startPreview` and `buildPreview`, and that prop stays as it is without the tag.

### Patch Changes

- Updated dependencies [e8e4411]
  - @unframework.dev/diagnostics@0.9.1
  - @unframework.dev/codegen@0.11.1
  - @unframework.dev/compiler@0.7.4
  - @unframework.dev/unplugin@0.4.18
  - @unframework.dev/testing@0.4.9

## 0.9.2

### Patch Changes

- @unframework.dev/compiler@0.7.3
  - @unframework.dev/testing@0.4.8
  - @unframework.dev/unplugin@0.4.17

## 0.9.1

### Patch Changes

- Updated dependencies [ae53247]
  - @unframework.dev/testing@0.4.7
  - @unframework.dev/compiler@0.7.2
  - @unframework.dev/unplugin@0.4.16

## 0.9.0

### Minor Changes

- e1419e2: Read the index of a preview you reference by URL each time the composed page loads. Before, `unframework preview build` wrote it into the page, so a new example in a reference didn't show until you built the composed page again. Now it shows on the next load, and a reference that was down during the build shows once it's up. The referenced host has to send `Access-Control-Allow-Origin` with `preview.json`, and the build warns when it doesn't. Any page can now show your preview's examples as written, and `preview.shells` is what lets a page set controls and show components. `PreviewIndex` gains an optional `unlisted`, and `buildPreview` also returns `warnings`. References by path work as before. **Breaking:** a reference on another origin no longer shows until its host sends that header for `preview.json`, so add it before you publish a page built with this version. The Astro frame of a reference built with 0.11.0 is left out until you build that preview again, since it could show another example.

### Patch Changes

- Updated dependencies [e1419e2]
  - @unframework.dev/compiler@0.7.1
  - @unframework.dev/testing@0.4.6
  - @unframework.dev/unplugin@0.4.15

## 0.8.0

### Minor Changes

- 4d65fac: Build several targets at once in `unframework preview build`, each in a process of its own. Before, the targets built one after another, so a preview of seven frameworks waited for each in turn. Now as many build at once as your machine has cores, and `--concurrency <n>` or `preview.concurrency` in `unframework.config.ts` sets another number. Every line a target prints starts with its name, like `[react]`, and when one fails, the build stops the others and the error names it. A build needs more memory this way, so lower the number if your machine runs out. With `1`, the targets build one after another as before, and their lines have no name in front. `buildPreview` takes `concurrency`, and `PreviewConfig` and `ResolvedPreviewConfig` have it too.
- 4d65fac: Add references to `unframework preview build`, so one preview can show others you've already built, with none of their targets built again. Before, a preview of every target had to build each one from source, even when CI had just built them one by one. Now you name built previews by URL or path in `preview.references`, or with `--reference <name>=<url or path>`, and `--references-only` writes the page alone. Every built preview publishes a `preview.json` index for this. A preview referenced by URL lists the origins that may show it in `preview.shells`, and answers only its own origin by default. `buildPreview` takes `references` and `referencesOnly` and also returns `references` and `unavailable`, `@unframework.dev/visual` exports the `PreviewIndex` and `UnavailableReference` types, and `@unframework.dev/compiler` exports `previewReferences` and the `PreviewConfig`, `PreviewReference` and `ResolvedPreviewConfig` types.

### Patch Changes

- 4d65fac: Load a styling engine's stylesheet once in `unframework preview build`, for all of a project's Astro renders. Before, the build loaded the sheet again for every example and component that imports it, so an engine like Styleframe built its whole CSS hundreds of times in a large project. Now a render uses the sheet that's already loaded, and the engine builds it again only when its plugin invalidates it. The dev preview and the tests still load the sheet on each render, so they see your edits. `ToolchainContext`, which `@unframework.dev/codegen` exports, takes an optional `immutable`, `false` by default, that says a project's files don't change while its toolchain runs.
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
  - @unframework.dev/codegen@0.11.0
  - @unframework.dev/compiler@0.7.0
  - @unframework.dev/unplugin@0.4.14
  - @unframework.dev/testing@0.4.5

## 0.7.8

### Patch Changes

- dbd6d3e: Build a large project's static preview several times faster. Before, `unframework preview build` compiled each example again every time it read it, and analyzed the same child components again for every module that used them, so each component you added made the others slower to build. Now each example is rewritten once and each child is analyzed once. The site it writes stays the same. `createProject` now keeps what it read of a file until you call `update` with that file. `createFileResolver` takes a new option, `immutable`, for files that don't change while you use the resolver. With it, each file is read once. `unframework preview` now stops with the system's error on an example file it may not read. Before, it listed the example with no controls. The syntactic type oracle also tries a file again after a read that failed.
- Updated dependencies [dbd6d3e]
  - @unframework.dev/compiler@0.6.0
  - @unframework.dev/unplugin@0.4.13
  - @unframework.dev/testing@0.4.4
  - @unframework.dev/codegen@0.10.0

## 0.7.7

### Patch Changes

- Updated dependencies [88e9fd6]
- Updated dependencies [154d3d0]
- Updated dependencies [3a33bab]
  - @unframework.dev/testing@0.4.3
  - @unframework.dev/diagnostics@0.9.0
  - @unframework.dev/codegen@0.10.0
  - @unframework.dev/compiler@0.5.6
  - @unframework.dev/unplugin@0.4.12

## 0.7.6

### Patch Changes

- Updated dependencies [2e00a20]
  - @unframework.dev/codegen@0.9.1
  - @unframework.dev/compiler@0.5.5
  - @unframework.dev/testing@0.4.2
  - @unframework.dev/unplugin@0.4.11

## 0.7.5

### Patch Changes

- @unframework.dev/compiler@0.5.4
  - @unframework.dev/testing@0.4.1
  - @unframework.dev/unplugin@0.4.10

## 0.7.4

### Patch Changes

- Updated dependencies [d03b732]
- Updated dependencies [d03b732]
  - @unframework.dev/testing@0.4.0
  - @unframework.dev/compiler@0.5.3
  - @unframework.dev/unplugin@0.4.9

## 0.7.3

### Patch Changes

- Updated dependencies [1805eb9]
- Updated dependencies [616ecda]
  - @unframework.dev/ir@0.10.0
  - @unframework.dev/codegen@0.9.0
  - @unframework.dev/compiler@0.5.2
  - @unframework.dev/testing@0.3.11
  - @unframework.dev/unplugin@0.4.8

## 0.7.2

### Patch Changes

- Updated dependencies [9b01bce]
  - @unframework.dev/ir@0.9.0
  - @unframework.dev/codegen@0.8.0
  - @unframework.dev/diagnostics@0.8.0
  - @unframework.dev/compiler@0.5.1
  - @unframework.dev/testing@0.3.10
  - @unframework.dev/unplugin@0.4.7

## 0.7.1

### Patch Changes

- Updated dependencies [c143ad2]
- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/diagnostics@0.7.2
  - @unframework.dev/compiler@0.5.0
  - @unframework.dev/codegen@0.7.0
  - @unframework.dev/ir@0.8.0
  - @unframework.dev/testing@0.3.9
  - @unframework.dev/unplugin@0.4.6

## 0.7.0

### Minor Changes

- c956682: An example can declare the capabilities a state of it needs, with `@requires interactivity` in its doc comment (ADR-0137). `unframework visual` then skips it on a target whose cell for one of them is unsupported, like Astro for a checkbox that starts mixed, and compares it on the others. The cell's status is `skipped`, with the outcome `requires-capability` and the target's reason, in `report.json`, on the report page and on the CLI's line. Only a declared capability is excused, and a malformed `@requires` is UF7012 and excuses nothing.
- c729446: Show each prop's real default in the preview's controls. `unframework preview` used to give every optional prop a "Default" choice. Now a control starts at the prop's default from the destructured props: selected in a choice, and the placeholder of a text or number field. A prop with no default it can read offers "Unset", and a control at its default sends nothing. A `@group <Name>` tag in a prop's doc comment files its control under that group. `ApiMember` gains an optional prop's `default` and its `group`, `ShapeMember` gains the member's doc comment as `doc`, and `PropControl` gains `default` and `group`, with `controlKit().controlFields` to lay the fields out by group.
- c729446: Let the preview's controls panel collapse, and let an embed choose its side. A button in the panel's heading collapses it to a rail, and the shell keeps that state for the next visit. An embed's `controls` parameter now takes `right`, `left` or `bottom`, and `controls=true` puts the panel on the right where it used to sit below the example. `collapsed=true` starts an embed's panel collapsed. The dot on a changed control is now a button that resets that control alone. **Breaking:** an embed with `controls=true` now shows its controls on the right, so add `controls=bottom` to keep them below the example.

### Patch Changes

- Updated dependencies [c956682]
- Updated dependencies [c729446]
- Updated dependencies [a241d54]
- Updated dependencies [5daf38c]
  - @unframework.dev/diagnostics@0.7.1
  - @unframework.dev/ir@0.7.0
  - @unframework.dev/codegen@0.6.1
  - @unframework.dev/compiler@0.4.5
  - @unframework.dev/unplugin@0.4.5
  - @unframework.dev/testing@0.3.8

## 0.6.3

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/codegen@0.6.0
  - @unframework.dev/diagnostics@0.7.0
  - @unframework.dev/compiler@0.4.4
  - @unframework.dev/testing@0.3.7
  - @unframework.dev/unplugin@0.4.4

## 0.6.2

### Patch Changes

- Updated dependencies [e44f1d7]
- Updated dependencies [e44f1d7]
- Updated dependencies [1e29d53]
  - @unframework.dev/diagnostics@0.6.1
  - @unframework.dev/testing@0.3.6
  - @unframework.dev/codegen@0.5.1
  - @unframework.dev/compiler@0.4.3
  - @unframework.dev/unplugin@0.4.3

## 0.6.1

### Patch Changes

- 666284a: Update `axe-core` to 4.14.1. `BASELINE_ENVIRONMENT` is now `mcr.microsoft.com/playwright:v1.65.1-noble linux/amd64`, the image of Playwright 1.65.1, so only a run in that image writes the committed visual baselines.

  The preview's example and component trees name each group from its row alone, without `aria-labelledby`. axe-core 4.14.1 runs `label-content-name-mismatch` by default, and that rule failed a group item whose name left out the text of its nested items.

- 666284a: Update the compiler's toolchain: `vite` 8.3.8, `rolldown` 1.3.3, `unplugin` 3.7.0, `astro` 7.4.13, `oxc-parser`, `oxc-codegen` and `@oxc-project/types` 0.160.0, and `@typescript-eslint/scope-manager` 8.74.0. `@unframework.dev/codegen` takes the oxc packages and the `vite` peer, `@unframework.dev/parser` and `@unframework.dev/type-oracle` take `oxc-parser`, `@unframework.dev/analyzer` takes the scope manager, `@unframework.dev/unplugin` takes `unplugin` and the `vite` and `astro` peers, and `@unframework.dev/visual` takes the `vite` peer. The compiled output doesn't change.

  Since oxc 0.155, oxc's JSX decodes a surrogate reference as Babel and esbuild do, so the analyser now reads them the same way (ADR-0127). A surrogate pair written as two references, like `&#xD83D;&#xDE00;`, reads as 😀 with no diagnostic. A lone one, like `&#xD83D;`, is UF3010, as a raw lone surrogate already was, instead of UF3009.

- 6c8556b: Move the `vitest` peer to 5.1.2, and the `@vitest/browser-playwright` peer of `@unframework.dev/testing` and `@unframework.dev/visual` to 5.1.2 too. Every project `defineTestConfig` builds, and so every project `unframework visual` runs, turns Vitest's module cache off (`fsModuleCache: false`): Vitest 5.1 turns it on by default, and its key leaves out `unframework.config.ts` and the compiler's version, so a run could test what an older compiler wrote. A toolchain that sets `test.fsModuleCache` now throws, as for any option `defineTestConfig` owns.
- Updated dependencies [5b03f5d]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [4d4b2c9]
- Updated dependencies [6bf7b6f]
- Updated dependencies [666284a]
- Updated dependencies [6c8556b]
- Updated dependencies [666284a]
- Updated dependencies [1d67ac9]
  - @unframework.dev/ir@0.5.0
  - @unframework.dev/codegen@0.5.0
  - @unframework.dev/unplugin@0.4.2
  - @unframework.dev/testing@0.3.5
  - @unframework.dev/diagnostics@0.6.0
  - @unframework.dev/parser@0.1.2
  - @unframework.dev/compiler@0.4.2

## 0.6.0

### Minor Changes

- 8b4ec12: Show what changed in the preview's controls panel, and put it back in one click. The panel is the same in `unframework preview`, a static preview build and an embed with `controls=true`, and it changes in five ways:

  - A control that left its first value shows a dot, and its name reads "(changed)". Each group shows how many of its controls changed, with a **Reset** button, and the panel's status line shows the count for all of them, with **Reset all**.
  - The unset choice reads "Default", and an optional text or number field shows "Default" as its placeholder.
  - An optional boolean, or a union with at most 4 choices of at most 24 characters together, is a row of segments: one click, one Tab stop, and the arrow keys move the choice. A longer union stays a list, and a required boolean stays a checkbox.
  - Each prop's name sits above its field at the panel's full width, and breaks only at its camelCase humps. Its type is on the right. When two groups have the same name, each shows its path on a row of its own.
  - Each group folds, and its "Set by the example" and "Not controllable" lists sit in one closed disclosure that gives their counts. A prop the preview can't set gets a short reason, like "an object", then its type.

## 0.5.3

### Patch Changes

- @unframework.dev/compiler@0.4.1
  - @unframework.dev/testing@0.3.4
  - @unframework.dev/unplugin@0.4.1

## 0.5.2

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [03b6dab]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [18cd60b]
- Updated dependencies [f29ccaa]
- Updated dependencies [487bad7]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/diagnostics@0.5.0
  - @unframework.dev/codegen@0.4.0
  - @unframework.dev/compiler@0.4.0
  - @unframework.dev/unplugin@0.4.0
  - @unframework.dev/testing@0.3.3

## 0.5.1

### Patch Changes

- Updated dependencies [348db69]
- Updated dependencies [ba64fcf]
  - @unframework.dev/ir@0.3.0
  - @unframework.dev/codegen@0.3.0
  - @unframework.dev/diagnostics@0.4.0
  - @unframework.dev/testing@0.3.2
  - @unframework.dev/compiler@0.3.2
  - @unframework.dev/unplugin@0.3.1

## 0.5.0

### Minor Changes

- cbee4db: Let an embedded example show its controls, take a colour mode and report its height. `embed.html` takes three optional parameters, and any other value shows a message that names the values it takes. Without them, an embed is unchanged.

  `controls=true` shows the example's controls below it, with the preview's props rule, and keeps their styles apart from the project's. `theme=light` or `theme=dark` sets `data-theme` and `color-scheme` on the embed's page before it renders, and the page that frames it can change the mode with `{ type: "unframework:embed", kind: "theme", theme }`. `resize=true` posts `{ type: "unframework:embed", kind: "resize", height }` to that page whenever the content's height changes, so it can size the `<iframe>`.

- 103d33c: Open an example by its own URL, so another page can show it in an `<iframe>`. `embed.html?example=<id>&target=<target>`, beside the preview's page in a static site from `unframework preview build` and on the dev preview's server, shows that example alone on that target, with no sidebar, canvas or controls. It takes no messages from the page that frames it, and an unknown or missing example or target shows a message instead of a blank page. Each frame's caption in the preview now has an **Open** link to the selected example's URL on that target.
- 60248fb: Add controls to an example in `unframework preview` and in a static preview. Selecting an example used to leave the controls panel empty, and now it shows a group for each component the example renders: a value reaches every instance that doesn't set the prop itself, so a colours example can toggle `disabled` and keep each button's colour. The preview rewrites the example for its own servers only, so `unframework visual` and the tests render it as written. It does so through the unframework plugin's new `transformSource` option, which gives the text to compile for a `.uf.tsx` or `.uf.ts` file in place of the one on disk.
- 90d0393: Centre examples in the preview, and add an `@layout` tag. `unframework preview` and `preview build` now centre every example and component in its frame, with `1rem` of padding, so a small component no longer sits in a corner. This moves every existing example.

  `@layout` in an example's doc comment changes how it sits, the way `display: flex` would: `row` or `column`, `justify-*`, `align-*`, `wrap` and a gap, like `@layout column align-start gap`. The gap comes from a scale, `gap-xs`, `gap-sm`, `gap`, `gap-lg` and `gap-xl` (`0.25rem` to `2rem`), or as a length like `gap-12px`.

  `@layout none` gives the old full-width block back, without padding. `Example` gains `layout`, and a malformed value is UF7012, whose description now covers it. `unframework visual` doesn't read the tag, so captures and baselines stay the same.

### Patch Changes

- Updated dependencies [60248fb]
- Updated dependencies [90d0393]
- Updated dependencies [f4f2374]
  - @unframework.dev/unplugin@0.3.0
  - @unframework.dev/diagnostics@0.3.1
  - @unframework.dev/testing@0.3.1
  - @unframework.dev/codegen@0.2.1
  - @unframework.dev/compiler@0.3.1

## 0.4.0

### Minor Changes

- 2f1bd19: Show a one-target preview at the canvas's full size. `unframework preview --target <t>`, and a static preview built for one target, now open with its frame across the whole canvas, as picking one target in a wider preview does, and leave out the **Targets** switch, which has nothing to choose. A preview of two or more targets still opens on **All**.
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
  - @unframework.dev/ir@0.2.0
  - @unframework.dev/testing@0.3.0
  - @unframework.dev/compiler@0.3.0
  - @unframework.dev/unplugin@0.2.0

## 0.3.0

### Minor Changes

- 58736dd: Add example metadata. A doc comment on an example's default export now gives `unframework preview` its description, and `@category`, `@title` and `@order` set where the preview lists it, under what name and in what order. Without a comment, an example takes its category from its directory and its title from its file name, so `src/components/button/examples/ButtonColors` is `Colors` in `Button`. `Example` gains `category`, `title`, `description` and `order`, `Preview` gains `diagnostics`, and a malformed tag is the new warning UF7012, which the preview prints and then ignores. `unframework visual` doesn't read the comment, so ids, baselines and reports stay the same. Code that builds an `Example` by hand must now set `category` and `title`.
- 58736dd: The preview has a new page. Its sidebar holds your examples as a tree of their categories, with a filter, and your components below them. The canvas shows the selection's title and description, with every target side by side or one at a time, and a docked panel holds the controls. The page follows your system's light or dark setting, keeps the theme you pick, and works from the keyboard: press `?` to list the shortcuts.
- 58736dd: Add `unframework preview build`, which writes the preview as a static site that any static host serves at any path, and `buildPreview` in `@unframework.dev/visual`, which the command runs. Each target's frame is built with Vite on its dev server's configuration, and Astro is rendered at build time with each entry's initial props.

### Patch Changes

- Updated dependencies [58736dd]
  - @unframework.dev/diagnostics@0.2.0
  - @unframework.dev/codegen@0.1.3
  - @unframework.dev/compiler@0.2.3
  - @unframework.dev/unplugin@0.1.4
  - @unframework.dev/testing@0.2.3

## 0.2.2

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/codegen@0.1.2
  - @unframework.dev/compiler@0.2.2
  - @unframework.dev/diagnostics@0.1.1
  - @unframework.dev/ir@0.1.1
  - @unframework.dev/testing@0.2.2
  - @unframework.dev/unplugin@0.1.3

## 0.2.1

### Patch Changes

- Updated dependencies [51da760]
  - @unframework.dev/codegen@0.1.1
  - @unframework.dev/compiler@0.2.1
  - @unframework.dev/testing@0.2.1
  - @unframework.dev/unplugin@0.1.2

## 0.2.0

### Minor Changes

- fc310cc: Add `vite` and `liveFonts` to `unframework.config.ts`, so a design system styled through an engine's Vite plugin, like Styleframe's, runs `unframework test`, `unframework visual` and `unframework preview` with no wrapper, where every `virtual:` import the engine serves failed to resolve before. `vite` is a function that each browser, server render and preview server calls with its `{ target, mode }`: its plugins are listed before Unframework's, every other key, like `optimizeDeps.include`, merges into the server's own config, the keys a server owns, like `root` or `server.host`, are refused, and Angular's compile declares every `virtual:` module itself, so a project needs no type file. `liveFonts` lists the font families a live capture may draw text in besides the bundled Inter, while a comparison with baselines still takes Inter alone. `@unframework.dev/testing/config` exports `withProjectVite`, `projectPlugins` and `passThroughDeclarations`, `@unframework.dev/compiler` exports `DEFAULT_PASS_THROUGH`, and `@uxfront/unframework/config` exports the types `ProjectViteConfig`, `ViteContext`, `ViteMode` and `VitePluginOption`.

### Patch Changes

- Updated dependencies [fc310cc]
  - @unframework.dev/compiler@0.2.0
  - @unframework.dev/testing@0.2.0
  - @unframework.dev/unplugin@0.1.1

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/codegen@0.1.0
  - @unframework.dev/compiler@0.1.0
  - @unframework.dev/diagnostics@0.1.0
  - @unframework.dev/ir@0.1.0
  - @unframework.dev/testing@0.1.0
  - @unframework.dev/unplugin@0.1.0
