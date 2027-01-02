# @unframework.dev/testing

## 0.5.1

### Patch Changes

- 782e5e3: Make a run in Firefox or WebKit (`UF_BROWSER`) fail only for real differences. Before, such a run also failed for things only Chromium does: how an engine spells a style, a stale paint or a sideways scroll in a capture, the composition events of Playwright's `fill` in Firefox, a click on an `<option>` in WebKit, and a page crash in Firefox 159 while axe ran. Now the harness evens these out, and Chromium's runs stay as they were. What an engine can't do goes in the quarantine for that engine alone: a `QuarantineEntry` takes an optional `browser`, `"firefox"` or `"webkit"`. The parity matrix is now version 6, and its tests can name the quarantined assertion they stopped at in `stopped`, so run the tests again before you merge matrices from an earlier version.

## 0.5.0

### Minor Changes

- b200f86: Make `expect.element` read the page once, so a check that fails does it at once. Before, a failing `expect.element` retried for the project's 5-second `expect.poll.timeout`, and a `view.user` action on an element that wasn't there, or a click, hover or wheel on one that wasn't visible, waited 5 seconds too, on a page the view had already settled. Now `expect.element(locator)` finds its element and runs its matcher once, and the action fails straight away with an error that names the locator. `expect.element(locator, { timeout })` and `expect.poll` still wait. **Breaking:** a check that waits on work the framework doesn't know of, like a real timer or a request, now fails unless it names its wait, so write `expect.element(locator, { timeout: 5000 })` there, or use `expect.poll`.

## 0.4.10

### Patch Changes

- Updated dependencies [d2a29c9]
  - @unframework.dev/target-solid@0.7.8
  - @unframework.dev/target-solid2@0.6.9
  - @unframework.dev/compiler@0.7.5
  - @unframework.dev/unplugin@0.4.19

## 0.4.9

### Patch Changes

- @unframework.dev/codegen@0.11.1
  - @unframework.dev/compiler@0.7.4
  - @unframework.dev/unplugin@0.4.18
  - @unframework.dev/target-angular@0.8.5
  - @unframework.dev/target-astro@0.8.2
  - @unframework.dev/target-qwik@0.8.5
  - @unframework.dev/target-react@0.8.6
  - @unframework.dev/target-solid@0.7.7
  - @unframework.dev/target-solid2@0.6.8
  - @unframework.dev/target-svelte@0.8.3
  - @unframework.dev/target-vue@0.6.3

## 0.4.8

### Patch Changes

- Updated dependencies [62f0826]
- Updated dependencies [dcb2fb8]
- Updated dependencies [e7eb66f]
  - @unframework.dev/target-qwik@0.8.4
  - @unframework.dev/target-solid@0.7.6
  - @unframework.dev/target-solid2@0.6.7
  - @unframework.dev/compiler@0.7.3
  - @unframework.dev/unplugin@0.4.17

## 0.4.7

### Patch Changes

- ae53247: Give a slow screenshot time to finish, so `unframework test` and `unframework visual` don't fail on a busy machine for a page that was only slow. Before, each screenshot and each accessibility snapshot had 5 seconds, and a slower one failed with an error like `locator.screenshot: Timeout 2944.85ms exceeded`. Now a whole capture gets up to 30 seconds, or half of the time its test has left if that's less, and so does each accessibility snapshot, in `view.expectParity` and in `toHaveAriaTree`. A page that never holds still fails as before, and the message now names the case and scenario.
- Updated dependencies [6083292]
  - @unframework.dev/target-svelte@0.8.2
  - @unframework.dev/compiler@0.7.2
  - @unframework.dev/unplugin@0.4.16

## 0.4.6

### Patch Changes

- Updated dependencies [e1419e2]
  - @unframework.dev/compiler@0.7.1
  - @unframework.dev/unplugin@0.4.15

## 0.4.5

### Patch Changes

- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [4d65fac]
- Updated dependencies [1d8c8ef]
  - @unframework.dev/codegen@0.11.0
  - @unframework.dev/target-astro@0.8.1
  - @unframework.dev/compiler@0.7.0
  - @unframework.dev/unplugin@0.4.14
  - @unframework.dev/target-vue@0.6.2
  - @unframework.dev/target-angular@0.8.4
  - @unframework.dev/target-qwik@0.8.3
  - @unframework.dev/target-react@0.8.5
  - @unframework.dev/target-solid@0.7.5
  - @unframework.dev/target-solid2@0.6.6
  - @unframework.dev/target-svelte@0.8.1

## 0.4.4

### Patch Changes

- Updated dependencies [dbd6d3e]
  - @unframework.dev/compiler@0.6.0
  - @unframework.dev/unplugin@0.4.13
  - @unframework.dev/codegen@0.10.0

## 0.4.3

### Patch Changes

- 88e9fd6: Close each target's browser as soon as its tests are done, so `unframework test` and `unframework visual` hold less memory. Before, Vitest kept a Chromium open for every target until the whole run ended. A run of four Inkline component families on seven targets now peaks at 4.2 GiB instead of 7.1 GiB, in about the same time. You change nothing in your project. A watch run and a headed browser stay open as before.
- Updated dependencies [3a33bab]
  - @unframework.dev/codegen@0.10.0
  - @unframework.dev/target-svelte@0.8.0
  - @unframework.dev/target-astro@0.8.0
  - @unframework.dev/compiler@0.5.6
  - @unframework.dev/unplugin@0.4.12
  - @unframework.dev/target-angular@0.8.3
  - @unframework.dev/target-qwik@0.8.2
  - @unframework.dev/target-react@0.8.4
  - @unframework.dev/target-solid@0.7.4
  - @unframework.dev/target-solid2@0.6.5
  - @unframework.dev/target-vue@0.6.1

## 0.4.2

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
  - @unframework.dev/compiler@0.5.5
  - @unframework.dev/unplugin@0.4.11
  - @unframework.dev/target-astro@0.7.3
  - @unframework.dev/target-react@0.8.3
  - @unframework.dev/target-svelte@0.7.2

## 0.4.1

### Patch Changes

- Updated dependencies [0b68ede]
  - @unframework.dev/target-solid2@0.6.3
  - @unframework.dev/compiler@0.5.4
  - @unframework.dev/unplugin@0.4.10

## 0.4.0

### Minor Changes

- d03b732: Add `runId` and `referenceProjects` to `createHarnessRun`'s options and `referenceProjects` to `HarnessContext`, so several processes can run one harness run: they share its scratch directories, and a follower in one process tells a reference in another that never finished a case (`reference-not-run`). Before, a follower read the reference's L10 captures and finished spec files only from its own process. Now the reference also records them under the run's `liveDir`, and a follower reads them from there. `specFinished` takes the run's `liveDir` as an optional fourth argument, `writeSummary` and `summarise` take `requiredProjects`, which fails a run where one of those projects wrote no matrix, and `mergeMatrices` merges cells in project order, whichever run ended first. `writeIfChanged` now writes a temporary file and renames it, so a reader never sees half of one.
- d03b732: Run a browser page's animation frames on a clock the harness drives. A settle waited two real 16 ms frames, so pages spent most of their time waiting. Now the setup replaces the page's `requestAnimationFrame` and `cancelAnimationFrame`, and a settle runs every queued callback in a task of its own at once. Between settles, the browser's next real frame runs them. A wheel input, a screenshot and a page that holds a `ResizeObserver` or an `IntersectionObserver` still wait real frames. `UF_FRAMES=real` keeps the browser's frames everywhere: `resolveHarnessMode` reads it and returns it as `frames`, `createHarnessRun` passes it to the `ufHarness` context, and the new `FrameMode` type names its two values.

### Patch Changes

- Updated dependencies [d03b732]
- Updated dependencies [2bb1180]
- Updated dependencies [d03b732]
- Updated dependencies [6c5ffd6]
  - @unframework.dev/target-angular@0.8.1
  - @unframework.dev/target-vue@0.5.2
  - @unframework.dev/target-qwik@0.8.0
  - @unframework.dev/compiler@0.5.3
  - @unframework.dev/unplugin@0.4.9

## 0.3.11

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
  - @unframework.dev/codegen@0.9.0
  - @unframework.dev/target-qwik@0.7.2
  - @unframework.dev/target-react@0.8.2
  - @unframework.dev/compiler@0.5.2
  - @unframework.dev/unplugin@0.4.8
  - @unframework.dev/target-astro@0.7.2
  - @unframework.dev/target-solid@0.7.2
  - @unframework.dev/target-solid2@0.6.2
  - @unframework.dev/target-svelte@0.7.1
  - @unframework.dev/target-vue@0.5.1

## 0.3.10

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
  - @unframework.dev/codegen@0.8.0
  - @unframework.dev/target-vue@0.5.0
  - @unframework.dev/target-solid@0.7.1
  - @unframework.dev/target-svelte@0.7.0
  - @unframework.dev/compiler@0.5.1
  - @unframework.dev/unplugin@0.4.7
  - @unframework.dev/target-astro@0.7.1

## 0.3.9

### Patch Changes

- Updated dependencies [c143ad2]
- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/target-astro@0.7.0
  - @unframework.dev/compiler@0.5.0
  - @unframework.dev/codegen@0.7.0
  - @unframework.dev/ir@0.8.0
  - @unframework.dev/target-vue@0.4.2
  - @unframework.dev/target-svelte@0.6.2
  - @unframework.dev/target-angular@0.7.0
  - @unframework.dev/target-qwik@0.7.0
  - @unframework.dev/target-react@0.8.0
  - @unframework.dev/target-solid@0.7.0
  - @unframework.dev/target-solid2@0.6.0
  - @unframework.dev/unplugin@0.4.6

## 0.3.8

### Patch Changes

- Updated dependencies [c729446]
- Updated dependencies [e05f548]
- Updated dependencies [a241d54]
  - @unframework.dev/ir@0.7.0
  - @unframework.dev/target-qwik@0.6.1
  - @unframework.dev/target-react@0.7.0
  - @unframework.dev/codegen@0.6.1
  - @unframework.dev/compiler@0.4.5
  - @unframework.dev/unplugin@0.4.5
  - @unframework.dev/target-angular@0.6.1
  - @unframework.dev/target-astro@0.6.1
  - @unframework.dev/target-solid@0.6.1
  - @unframework.dev/target-solid2@0.5.1
  - @unframework.dev/target-svelte@0.6.1
  - @unframework.dev/target-vue@0.4.1

## 0.3.7

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/codegen@0.6.0
  - @unframework.dev/target-react@0.6.0
  - @unframework.dev/target-vue@0.4.0
  - @unframework.dev/target-svelte@0.6.0
  - @unframework.dev/target-solid@0.6.0
  - @unframework.dev/target-solid2@0.5.0
  - @unframework.dev/target-angular@0.6.0
  - @unframework.dev/target-qwik@0.6.0
  - @unframework.dev/target-astro@0.6.0
  - @unframework.dev/compiler@0.4.4
  - @unframework.dev/unplugin@0.4.4

## 0.3.6

### Patch Changes

- 1e29d53: Run the hydrate projects after the browser followers in a live Chromium run. Every page project's browser commands go through Vitest's main process, so the eight hydrate projects beside the followers slowed their screenshots, clicks and ARIA snapshots: in a loaded full run, a follower's 10-scenario test took 30 to 33 seconds of its 60-second timeout, and 13 seconds once the hydrate projects ran after it. The full run got shorter too. Update runs, CI's baseline mode, Firefox and WebKit keep their groups.
- Updated dependencies [e1066c6]
  - @unframework.dev/target-angular@0.5.1
  - @unframework.dev/target-astro@0.5.1
  - @unframework.dev/target-qwik@0.5.1
  - @unframework.dev/target-react@0.5.1
  - @unframework.dev/target-solid@0.5.1
  - @unframework.dev/target-svelte@0.5.1
  - @unframework.dev/target-vue@0.3.2
  - @unframework.dev/codegen@0.5.1
  - @unframework.dev/compiler@0.4.3
  - @unframework.dev/unplugin@0.4.3
  - @unframework.dev/target-solid2@0.4.1

## 0.3.5

### Patch Changes

- 666284a: Update `csstype` to 3.2.4 in `@uxfront/unframework`, `magic-string` to 1.4.5 in `@unframework.dev/codegen` and `@unframework.dev/unplugin`, and `parse5` to 8.1.1 in `@unframework.dev/testing`. The new ranges are `^3.2.4`, `^1.4.5` and `^8.1.1`.
- 666284a: Update `axe-core` to 4.14.1. `BASELINE_ENVIRONMENT` is now `mcr.microsoft.com/playwright:v1.65.1-noble linux/amd64`, the image of Playwright 1.65.1, so only a run in that image writes the committed visual baselines.

  The preview's example and component trees name each group from its row alone, without `aria-labelledby`. axe-core 4.14.1 runs `label-content-name-mismatch` by default, and that rule failed a group item whose name left out the text of its nested items.

- 6c8556b: Move the `vitest` peer to 5.1.2, and the `@vitest/browser-playwright` peer of `@unframework.dev/testing` and `@unframework.dev/visual` to 5.1.2 too. Every project `defineTestConfig` builds, and so every project `unframework visual` runs, turns Vitest's module cache off (`fsModuleCache: false`): Vitest 5.1 turns it on by default, and its key leaves out `unframework.config.ts` and the compiler's version, so a run could test what an older compiler wrote. A toolchain that sets `test.fsModuleCache` now throws, as for any option `defineTestConfig` owns.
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
- Updated dependencies [666284a]
- Updated dependencies [1d67ac9]
  - @unframework.dev/target-angular@0.5.0
  - @unframework.dev/ir@0.5.0
  - @unframework.dev/codegen@0.5.0
  - @unframework.dev/unplugin@0.4.2
  - @unframework.dev/target-qwik@0.5.0
  - @unframework.dev/target-astro@0.5.0
  - @unframework.dev/target-react@0.5.0
  - @unframework.dev/target-solid@0.5.0
  - @unframework.dev/target-solid2@0.4.0
  - @unframework.dev/target-svelte@0.5.0
  - @unframework.dev/compiler@0.4.2
  - @unframework.dev/target-vue@0.3.1

## 0.3.4

### Patch Changes

- Updated dependencies [dd73170]
- Updated dependencies [d3925a2]
  - @unframework.dev/target-astro@0.4.1
  - @unframework.dev/target-angular@0.4.1
  - @unframework.dev/compiler@0.4.1
  - @unframework.dev/unplugin@0.4.1

## 0.3.3

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [03b6dab]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [18cd60b]
- Updated dependencies [f29ccaa]
- Updated dependencies [3c69c42]
- Updated dependencies [487bad7]
- Updated dependencies [0932da7]
- Updated dependencies [d051eaa]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/codegen@0.4.0
  - @unframework.dev/compiler@0.4.0
  - @unframework.dev/target-react@0.4.0
  - @unframework.dev/target-vue@0.3.0
  - @unframework.dev/target-svelte@0.4.0
  - @unframework.dev/target-solid@0.4.0
  - @unframework.dev/target-solid2@0.3.0
  - @unframework.dev/target-angular@0.4.0
  - @unframework.dev/target-qwik@0.4.0
  - @unframework.dev/target-astro@0.4.0
  - @unframework.dev/unplugin@0.4.0

## 0.3.2

### Patch Changes

- ba64fcf: Audit a capture's fonts with one round trip to the browser instead of one for each element. The L10 font audit now sends every element's request before it waits for an answer, so its time no longer grows with how busy the test run is. In a full local run, where every page project shares Vitest's main process, the audit's 430 requests for one 10-scenario test took about 20 seconds, and the test came close to its 60-second timeout. The audit checks the same elements and reports the same fonts as before.
- Updated dependencies [348db69]
  - @unframework.dev/ir@0.3.0
  - @unframework.dev/codegen@0.3.0
  - @unframework.dev/target-react@0.3.0
  - @unframework.dev/target-svelte@0.3.0
  - @unframework.dev/target-solid@0.3.0
  - @unframework.dev/target-solid2@0.2.0
  - @unframework.dev/target-angular@0.3.0
  - @unframework.dev/target-qwik@0.3.0
  - @unframework.dev/target-astro@0.3.0
  - @unframework.dev/compiler@0.3.2
  - @unframework.dev/target-vue@0.2.2
  - @unframework.dev/unplugin@0.3.1

## 0.3.1

### Patch Changes

- Updated dependencies [60248fb]
- Updated dependencies [f4f2374]
  - @unframework.dev/unplugin@0.3.0
  - @unframework.dev/codegen@0.2.1
  - @unframework.dev/compiler@0.3.1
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

- de1d9d0: Add async setup: a component may be `async` and declare what it waits for as `const user = await loadUser(id)` at the top of its setup. The server renders what it loaded, a client mount renders once the setup resolves, and a hydrated page keeps the server's HTML while the setup runs again. Async components compile to all seven targets, and the JSX types accept one as a tag.

  An `await` that isn't the whole value of a top-level `const` is UF2038, and an `await` after another setup item, or one that reads more than props, module values and earlier awaits, is UF2039. An async component as a `<component is>` candidate is UF1002 for now.

  Two hosts do one thing each: a hand-written Vue parent wraps an async component in `<Suspense>`, and a Svelte app sets `compilerOptions.experimental.async` for the files that await. On Svelte, a `provide` that reads an awaited value is UF1002.

  `@unframework.dev/target-svelte`'s mount and hydrate adapters now make a prop's state without writing it, so a component mounted after an async one, in Svelte's async mode, no longer fails with `state_unsafe_mutation`.

  `@unframework.dev/testing`'s hydrate projects now give the focus back to the hydrated view after the client render they compare it with, so a component that focuses as it mounts keeps the focus.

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
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
  - @unframework.dev/codegen@0.2.0
  - @unframework.dev/ir@0.2.0
  - @unframework.dev/target-angular@0.2.0
  - @unframework.dev/target-astro@0.2.0
  - @unframework.dev/target-qwik@0.2.0
  - @unframework.dev/target-react@0.2.0
  - @unframework.dev/target-solid@0.2.0
  - @unframework.dev/target-svelte@0.2.0
  - @unframework.dev/target-vue@0.2.0
  - @unframework.dev/compiler@0.3.0
  - @unframework.dev/unplugin@0.2.0
  - @unframework.dev/target-solid2@0.1.0

## 0.2.3

### Patch Changes

- @unframework.dev/codegen@0.1.3
  - @unframework.dev/compiler@0.2.3
  - @unframework.dev/unplugin@0.1.4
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
  - @unframework.dev/codegen@0.1.2
  - @unframework.dev/compiler@0.2.2
  - @unframework.dev/ir@0.1.1
  - @unframework.dev/target-angular@0.1.2
  - @unframework.dev/target-astro@0.1.2
  - @unframework.dev/target-qwik@0.1.2
  - @unframework.dev/target-react@0.1.2
  - @unframework.dev/target-solid@0.1.2
  - @unframework.dev/target-svelte@0.1.2
  - @unframework.dev/target-vue@0.1.2
  - @unframework.dev/unplugin@0.1.3

## 0.2.1

### Patch Changes

- Updated dependencies [51da760]
  - @unframework.dev/codegen@0.1.1
  - @unframework.dev/compiler@0.2.1
  - @unframework.dev/target-angular@0.1.1
  - @unframework.dev/target-astro@0.1.1
  - @unframework.dev/target-qwik@0.1.1
  - @unframework.dev/target-react@0.1.1
  - @unframework.dev/target-solid@0.1.1
  - @unframework.dev/target-svelte@0.1.1
  - @unframework.dev/target-vue@0.1.1
  - @unframework.dev/unplugin@0.1.2

## 0.2.0

### Minor Changes

- fc310cc: Add `vite` and `liveFonts` to `unframework.config.ts`, so a design system styled through an engine's Vite plugin, like Styleframe's, runs `unframework test`, `unframework visual` and `unframework preview` with no wrapper, where every `virtual:` import the engine serves failed to resolve before. `vite` is a function that each browser, server render and preview server calls with its `{ target, mode }`: its plugins are listed before Unframework's, every other key, like `optimizeDeps.include`, merges into the server's own config, the keys a server owns, like `root` or `server.host`, are refused, and Angular's compile declares every `virtual:` module itself, so a project needs no type file. `liveFonts` lists the font families a live capture may draw text in besides the bundled Inter, while a comparison with baselines still takes Inter alone. `@unframework.dev/testing/config` exports `withProjectVite`, `projectPlugins` and `passThroughDeclarations`, `@unframework.dev/compiler` exports `DEFAULT_PASS_THROUGH`, and `@uxfront/unframework/config` exports the types `ProjectViteConfig`, `ViteContext`, `ViteMode` and `VitePluginOption`.

### Patch Changes

- Updated dependencies [fc310cc]
  - @unframework.dev/compiler@0.2.0
  - @unframework.dev/unplugin@0.1.1

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/codegen@0.1.0
  - @unframework.dev/compiler@0.1.0
  - @unframework.dev/ir@0.1.0
  - @unframework.dev/target-angular@0.1.0
  - @unframework.dev/target-astro@0.1.0
  - @unframework.dev/target-qwik@0.1.0
  - @unframework.dev/target-react@0.1.0
  - @unframework.dev/target-solid@0.1.0
  - @unframework.dev/target-svelte@0.1.0
  - @unframework.dev/target-vue@0.1.0
  - @unframework.dev/unplugin@0.1.0
