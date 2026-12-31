# @unframework.dev/testing

The cross-target test API (plan §7.3, §8.5): one spec, written once, runs in every
`browser:<target>` project and verifies the shared expectations layer by layer. It stays
`private` until its first release (ADR-0085). Now published, unframework.dev documents it for users
(`apps/web/content/docs/4.tooling/5.testing.md`).

```ts
// cases/state/counter/counter.test.ts
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import Counter from "./Counter.uf.tsx";

describeTargets("state/counter", () => {
	it("renders the initial count", async () => {
		const view = await mountScenario(Counter, "initial");
		await view.expectParity("initial"); // L7 DOM + ARIA, L9 (no steps), L10 pixels, L11 axe
		await expect.element(view.getByRole("status")).toHaveTextContent("2"); // L8
	});

	it("increments and emits the new value", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(Counter, "initial");
		await view.user.click(view.getByRole("button", { name: "+3" })); // a step of the trace
		await view.expectParity("after-increment"); // L9 compares the step with the trace
		await expect.element(view.getByRole("status")).toHaveTextContent("5");
		expect(view.emitted("change")).toEqual([[5]]);
	});
});
```

## Public API

The root entry is the public API, exactly (ADR-0085). `tests/repo/test/testing-api.test.ts` pins
these names, and the corpus's lint rule (`oxlint.config.ts`, tested by
`tests/repo/test/corpus-imports.test.ts`) refuses any other import from a spec:

- **Runtime:** `describeTargets`, `it`, `test`, `mount`, `mountScenario`, `allowConsole`,
  `capturedConsole` and `currentTarget`.
- **Types:** `View`, `ViewOptions`, `ComponentMountOptions`, `Props`, `NotAFunction`, `ViewUser`,
  `ClickOptions`, `ViewClock`, `TraceStep`, `SpecOptions`, `SpecTest`, `ParityOptions`,
  `PixelTolerance`, `ConsoleEntry`, `CaseConfig`, `SsrScenario` and `NoAxeViolationsOptions`.
- **Matchers,** which `./setup` registers: `toHaveNoAxeViolations(options?)` and
  `toHaveAriaTree(expected)` (below).
- **The case:** its directory, its spec, its main `.uf.tsx`, the generated `__expected__/`, and
  `case.json`'s `ssr`, `axe`, `colorScheme`, `reference` and `main`.

The subpaths are internal, for the harness and the test configuration, never for a spec:

| Subpath       | Holds                                                                                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `./harness`   | The browser machinery: `registerTarget`, `cleanup`, `captureVisual`, `checkLayers`, `LAYERS`, `LayerFailure`, `recordLayer`, `installMatchers`, the layer and adapter types, `HarnessContext` |
| `./setup`     | The setup file every browser project loads first (below)                                                                                                                                      |
| `./<target>`  | The setup file that registers a target's mount adapter                                                                                                                                        |
| `./node`      | The Node side: the browser commands, the write policy, the mode, the reporter and the summary                                                                                                 |
| `./normalize` | The normalizer                                                                                                                                                                                |
| `./ssr`       | `describeServerRender(cases)`, the one server render comparison (L6, L13), which the corpus's ssr spec calls with its own skips                                                               |
| `./ssr/spec`  | The ssr spec `defineTestConfig`'s `ssr:<target>` projects run, by its resolved path                                                                                                           |
| `./cli`       | `run(args, io)`, the `unframework test` command, which the umbrella registers                                                                                                                 |

`./config` is public, for a project's `vitest.config.ts`: `defineTestConfig` (below).

## A project's tests (`@unframework.dev/testing/config`)

`defineTestConfig(options?)` resolves to the Vitest configuration of a project's tests (ADR-0086).
It holds one `browser:<target>` project in Chromium and one `ssr:<target>` project for each target
of its `unframework.config.ts`, built from the pieces the corpus's harness uses. `unframework test`
(`./cli`) runs it, or the project's own `vitest.config.ts` when it has one.

| Option          | Default                                               | What it does                                                                           |
| --------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `targets`       | `unframework.config.ts`'s `targets`                   | The targets to test                                                                    |
| `include`       | `["**/*.test.ts"]`, never in `node_modules` or `dist` | The test files, relative to the root                                                   |
| `reference`     | `vue` when tested, else the first target              | The target that writes `__expected__/`. It always joins the run                        |
| `pixels`        | `live`                                                | `live` compares with the reference's capture, in CI too, and `baseline` with baselines |
| `toolchainDirs` | `package.resolveFrom`, then the root                  | Where each target's compiler stack resolves from (Angular's)                           |
| `root`          | the working directory                                 | Where `unframework.config.ts` is: case ids are relative to it                          |

- **A project's Vite config** (ADR-0104), `vite` in `unframework.config.ts`: each `browser:` and
  `ssr:` project calls it with `{ target, mode }`. The project merges what it gives with
  `withProjectVite(config, vite, context)`: the project's plugins, flattened, before the unplugin,
  and every other key through Vite's `mergeConfig` after the toolchain's fragment.

  It refuses the keys a server owns (`OWNED_KEYS`, `OWNED_SERVER_KEYS`). It throws on a function
  that throws, a promise that rejects, a value that is no config or a plugin with no `name`, and
  names the field and the reason. `projectPlugins(vite, context)` gives `ToolchainContext.plugins`,
  so Astro's render server loads the plugins too. The preview builds its servers with both.

- **Pass-through declarations** (ADR-0104): `passThroughDeclarations(root)` writes
  `node_modules/.cache/unframework/pass-through.d.ts`, with `declare module "virtual:*";` for each
  default prefix. Every toolchain gets it as `ToolchainContext.declarations`, so Angular's ngtsc
  takes any pass-through module with no type file from the project.
- **A project's live fonts** (ADR-0105): `liveFonts` reaches the run's `HarnessContext`. In a live
  comparison, `captureAt`'s font audit lets a glyph in a listed family pass, as CDP names it. A
  comparison with baselines takes Inter alone, whatever the list says.

- **A case** is a directory with one test file. Its id is its path from the root. Its main source is
  `case.json`'s `main`, relative to the case and maybe outside it, or else its only `.uf.tsx`
  (`discoverCases`, `src/config/cases.ts`). Two test files in one directory, no main source, a test
  file at the root and an unknown `case.json` key throw at startup, naming the fix.
- **The run** narrows to `UF_TARGETS` (`--target`), always with the reference and any target a case
  names as its own (`runTargets`). It writes with `UF_UPDATE=1` (`--update`). Its scratch goes in
  the root's `.reports/` and `.live/`.

  Installed under `node_modules`, the package is inlined in the ssr projects (`TESTING_PACKAGE`) and
  left out of the browser projects' dep optimizer. That way its imports go through the project's
  Vite pipeline and share one Vitest runner. The target packages are inlined in the ssr projects too
  (`TARGET_PACKAGES`), so a server renderer loads the framework copy the component loads. Qwik's
  target is left out of the dep optimizer, since its mount adapter needs Qwik's plugin.

  The mode is a project's (`resolveHarnessMode({ project })`): pixels compare live unless the
  project chose `baseline`, and CI may compare live. It runs in Chromium alone.

- **Every run compiles your components again** (ADR-0129). Each project sets Vitest's
  `fsModuleCache` to `false`, since the cache's key leaves out `unframework.config.ts` and the
  compiler's version. So a cached module could be what an older compiler wrote. A toolchain that
  sets it throws, like any option `defineTestConfig` owns.
- **The browser projects share Vitest's page budget.** Vitest 5.1 gives every browser project of a
  group one budget of tester pages: the run's `maxWorkers`. It defaults to the CPUs less one. To
  give a run of many targets more pages, pass `-- --maxWorkers <n>` to `unframework test`.
- **A browser closes once its target's tests are done** (ADR-0176). Vitest keeps each project's
  browser until the run ends, so a run of seven targets would hold seven. A watch run and a headed
  browser keep theirs.
- **A module that fails to compile fails its own spec alone.** The browser projects keep Vite from
  sending the error to every page they serve (`noErrorBroadcast`, a copy of the harness's). The
  error's overlay would cover every later spec's page and capture.
- **The toolchains, for a host outside the test projects:** `loadToolchain(target)` loads a target's
  toolchain from this package, which depends on every target. `toolchainClientFile(toolchain)` gives
  its mount adapter's file, so a Vite server can import it by path where the project doesn't install
  the target package. The preview builds its servers from them (ADR-0088).
- **`unframework test [--target <t>]… [--update] [-- <vitest args>]`** passes what follows `--` to
  Vitest, refuses Vitest's `--update`, and exits 0, 1 on a failed test, or 2 on a usage or
  configuration error.

## Browser (`@unframework.dev/testing`)

- **`mount(component, { props, clock? })`** mounts with the project's registered adapter into a
  `<div data-uf-root>` in the page's `<body>`. It returns a **`View`**: `container`, a `locator`
  (`page.getByTestId("uf-root-N")`, stable as the DOM changes), `getBy*` queries scoped to the
  container and to what the view teleported, `html()` (the normalized DOM), `settle()`,
  `rerender(props)`, `user`, `clock`, `emitted(name)`, `events()` and `unmount()`.

  A component imported from a `.uf.tsx` is typed as its authored function, so `props` (and
  `rerender`'s) are checked against its props type. The untyped overload takes only what isn't a
  function (the test stubs).

- **What a view teleports** (ADR-0098) is the view's: each element its render appends to `<body>`
  outside its container. It carries a test id of the view's, `uf-root-N-teleported`, so the `getBy*`
  queries and `view.user` reach it and what it holds, as they reach what the container holds.
  `locator` is the container alone.

  `html()` and L7 write each one after the container's children, in a `<uf:teleported>` marker. L7's
  ARIA snapshot, L10's geometry (under `uf:teleported[i]/`) and screenshot, and L11's axe cover it
  too. An element with a `data-testid` of its own fails the test, since the stamp would replace it.

- **Settling waits for animations** (ADR-0100): each settle also waits until no CSS transition, CSS
  animation or Web Animation in the page runs, for at most 2 seconds. That way no capture samples
  one mid-way.

  The reset gives every transition and animation no duration. So a settle waits only for one that a
  test gives a duration, in a `<style>` it appends to `<head>`. One still running after 2 seconds
  fails the settle.

- **Frames run on a clock the harness drives** (ADR-0159): the page's `requestAnimationFrame`
  queues its callback, and a settle runs every queued callback together, in a task of its own, at
  once. A settle waits two of these frames in place of two real 16 ms
  frames. Between settles, the browser's next real frame runs the queue. A wheel input and a screenshot still wait two real frames, and so
  does every settle while the page holds a `ResizeObserver` or an `IntersectionObserver` that
  observes anything, since only a real frame delivers them. `UF_FRAMES=real` keeps the browser's
  own frames everywhere, as the nightly does.

- **The focus after `client agreement`** (ADR-0101): a hydrate project's client render of the same
  props gives the focus back to the element that held it. That way a component that focuses as it
  mounts keeps the focus in the hydrated view.
- **The after-test check** (ADR-0098): once a test's views are unmounted, `<body>` holds no element
  the test added, or the test fails L8, naming each one. A component removes what it appends to
  `<body>`, a teleport's content or a toast container among it, as it unmounts.
- **`mountScenario(component, name, { clock? })`** mounts with `case.json`'s `ssr[name].props`, so a
  browser scenario and its server twin render the same props. The test then checks it with
  `expectParity(name)`. A scenario `case.json` can't hold (an explicit `undefined`, a rerender) is
  browser-only: mount it with `mount` and say so in a comment.
- **`view.rerender(props)`** renders the component again with new props, as a parent would, and
  waits until it has settled, as `mount` does. The props are replaced whole: a prop the new props
  lack takes its default again (each adapter's `rerender`, ADR-0043). It records a step of the
  view's trace, `rerender {…props as JSON}`, as an action does.
- **`toHaveNoAxeViolations(options?)`** runs axe-core on an element with L11's options
  (`src/browser/axe.ts`). It passes on no violation, or on exactly the rules `options.expected`
  lists. **`toHaveAriaTree(expected)`** compares an element's ARIA snapshot with one tree that holds
  on every target. It takes and normalizes the snapshot as L7 takes a view's (Angular's hosts
  inline, generated ids renamed), and ignores the indentation and the blank lines around `expected`.

  Both take `expect.element(locator)` or an element, and both are typed on Vitest's `Matchers`. They
  fail with the target's name, and `toHaveAriaTree` with a line diff too. Vitest's own
  `toMatchAriaSnapshot()` and `toMatchAriaInlineSnapshot()` read the raw tree of one target, and
  stay as they are.

- **`it(name, { requires }, fn)`** and **`test`** (ADR-0050): Vitest's, plus `requires`, the
  capabilities a test needs (`["interactivity"]`, typed by `CapabilityName`). On a target whose cell
  for one of them is unsupported (Astro's `interactivity`), the setup file skips the test before it
  runs. It records `skip(requires <capability>: <the target's reason>)` on L7, L8, L9, L10, L11, L13
  and L14, and `skipped` on the test's record. The matrix then shows it, and the summary excuses
  that test's scenarios on that target alone.

  The cells come from Node (`test.provide.ufCapabilities`), never from importing a target. It
  refuses `skip`, `only`, `todo`, `fails`, `retry`, `repeats`, `concurrent` and `tags`,
  `requires: []` and an unknown capability.

  Every test of a case the target has no output for is skipped there the same way, whatever it
  requires, with `no output: <the errors>` on every layer. `test.provide.ufNoOutput` lists those
  cases by case id, with the errors it expects for the target, and the harness gives its spec a
  stand-in for the component. The summary excuses it on that target alone.

  A case the target can't compile yet gets a stand-in too (`test.provide.ufStandIn`, by case id,
  with the cause, ADR-0068). Its tests aren't skipped: the setup first records L7, L8, L9, L10, L11,
  L13 and L14 as failed with the cause (`recordStandIn`), and `standIn` on the test's record. The
  summary excuses its scenarios on that target alone, and its cells still fail.

- **`view.user`** acts as a person does, through Playwright's real input (ADR-0050). An action is
  the inputs a person gives apart in time, each dispatched alone (the `ufInput` command).

  `click(target, { position? })` moves the mouse onto the element, then presses and releases its
  main button. An element that is not visible is refused at once (ADR-0189). The move is Playwright's
  hover, which waits until the element is stable and the element under the point. Then a disabled
  element is refused, where Playwright's click would wait until its timeout.

  `dblClick` and `tripleClick` press and release the main button two and three times (the second
  release fires `dblclick`). `hover` and `unhover` move the mouse.

  `type(target, text)` focuses the element (Playwright's `locator.focus()`) and presses and releases
  each key of `text` in turn. Then it releases every key still held. `keyboard(text)` presses the
  keys where the focus is (the frame, when nothing has it).

  `tab` presses and releases Tab, with Shift held for `{ shift: true }`, after focusing the frame.
  `fill` and `clear` focus the field, then fill or clear it as Playwright does, in one input. The
  page sees no composition event during one, though Playwright's Firefox inserts the text as an IME
  would (ADR-0191).
  `focus` (the `ufFocus` command) and `selectOptions` are one input each. `wheel` moves the mouse
  onto the element, then turns the wheel `times` steps (a `direction` is 100 pixels a step, as
  Vitest's).

  In a key text, a character types itself, and `{Enter}` presses and releases a key as Playwright
  names it. `{Shift>}` holds the key (until `{/Shift}`, in this action or a later one) and
  `{/Shift}` releases it.

  `{{` and `[[` type a brace and a bracket. A character Playwright's US layout lacks is inserted as
  text, with no key events, as Vitest's keyboard does. The rest of Vitest's keyboard syntax
  (`[KeyA]`, `{a>3}`), a key pressed while held or released while not held, and an empty text are
  refused before any input.

  Each input runs through the adapter's `interact` (React's `act`, Qwik's lazily loaded handlers).
  Then it settles until two rounds in a row read the same DOM and the same number of emits (at most
  ten, or L9 fails "did not settle after an input of …"), before the next is dispatched. It waits
  like this since the time between a person's two inputs lets a framework that renders in a task of
  its own render (Angular).

  Dispatched back to back, two inputs could land before one such render, and a watcher would be
  called back once for both, or not at all, by chance. So a watcher of a field's text is called back
  once for each key typed, on every target. After the last input the action settles the same way and
  records one step: `{ action, dom, aria, events }`.

  Each action takes a locator under this view's root only. An element, the page's locator, another
  view's or the root itself is refused, since a step names its target the same way on every target.

  An action reads its target before it starts, since the page is settled: a locator that matches
  nothing fails at once, with an error that names it (ADR-0189). The rest of an input waits at most
  the provider's action timeout (5 s).

  A key a test leaves held is released when it ends. On a target that runs no client code an action
  throws: the test should declare `requires: ["interactivity"]`.

- **`view.clock`**, for a view mounted with `{ clock: true }` (ADR-0050): the page's `setInterval`
  and `clearInterval` are Vitest's fakes, installed before the component mounts. That means its
  intervals fire only when the spec advances the clock. `view.clock.tick(ms)`, a positive whole
  number of milliseconds, runs every interval due on the way one at a time, as real time would.

  Each interval fires alone, in a task of its own, through the adapter's `interact`. The view then
  settles as after an action (until two rounds read the same DOM and emits) before the next is due.
  So a framework that renders in a task of its own (React, Angular, Qwik) renders between two
  intervals, and a watcher calls back once for each. Intervals due at the same moment run one after
  another, settled between them.

  Writes in two tasks with no render between them are outside the contract, and the clock never
  makes them. The tick records one step, `tick <ms>ms`, holding what every interval did. After an
  unmount it advances the clock the same way, settling the page after each interval, and records no
  step. `view.emitted` then shows what an interval the component failed to stop emitted.

  The tick reads the due times from Vitest's fake clock (`setInterval.clock`), and fails if it no
  longer can. More than 1000 intervals in one tick (an interval of no time) fail it, as Vitest's own
  advance does. `Date`, `performance`, `setTimeout` and the frames stay real, since no framework's
  scheduler calls `setInterval` and Vitest's own waits keep the timers it saved at startup.

  The clock is the page's, so one view of a test may have one (a second throws before it mounts). A
  tick throws for a view mounted without one, and on a target that runs no client code. The setup
  gives the page its real intervals back when the test ends, after the unmount. That way a teardown
  clears its interval on the clock that set it.

- **`view.emitted(name)`** gives the arguments of each emit of a declared event, in order (`[[5]]`).
  **`view.events()`** gives every emit as `[name, ...args]`. The adapter listens to exactly the
  events the component declares. The project's own compile of the case's main source reports them
  (`ufComponentEvents`), and a stub registers its own.

  Each emit's arguments are copied as plain data when they arrive. Trailing `undefined` arguments
  are dropped first, since a listener can't tell them from absent ones. A function, any other
  `undefined`, a non-finite number, a `Map` or `Set`, a DOM event or node, or a class instance fails
  the test at the next settle. The failure names the event and where in its payload.

  Generated ids (`uf-id-…`) are renamed as `html()` renames them, wherever they stand in a string.
  Both throw for an event the component doesn't declare, and on a target that runs no client code.

- **L9, interaction traces.** `expectParity(name)` compares the steps since the mount or the
  previous `expectParity` with `__expected__/trace.<name>.json` (the reference writes it, every
  other target must match), then forgets them. With no step, the file must not exist and L9 records
  `skip(no scripted interaction)`. A step no `expectParity` compares fails L9 when the test ends.

  The file is pretty JSON, `{ "version": 1, "steps": [...] }`. Each step's `dom` and `aria` is a
  list of lines, and its `events` are grouped by name (names sorted, each name's emits in order).
  The order of different effects one run triggers isn't part of the contract.

- **`view.expectThrown(step)`** runs a `view.user` step that makes the component throw, and records
  L14: the first `Error`'s top frame in the case must map to the line of the case's source that
  holds `throw` (ADR-0078). What the step logs is excused from L13, and it leaves no step for L9.
- **`view.expectParity(name, { tolerance? })`** settles, then verifies the scenario against the
  case's shared expectations: L7 (`__expected__/dom.<name>.html` and Playwright's
  `aria.<name>.yaml`), L9 (`trace.<name>.json`, below), L10 (geometry and computed styles, then
  pixels, through `ufVisualCapture`) and L11 (axe-core on the container: no violations, or exactly
  `case.json`'s `axe` list).

  Each layer and the scenario are recorded in `task.meta.uf`. It resolves even when a layer fails,
  so the test's own assertions after it run too (L8). The setup file then fails the test with every
  failed layer. Only a misuse rejects (a name that isn't kebab-case or that the spec checked
  already, a tolerance without a reason).

  No landmark wraps the mount root, so a component may render its own `<main>`. Axe's `region` rule
  (all content inside landmarks) is off, since placing a component in the page's landmarks is the
  page's job.

- **L10 captures what styles change.** Each element records its border box and 68 computed
  properties (`GEOMETRY_STYLE_PROPERTIES`), offsets, `text-shadow` and `outline-offset` among them,
  and each text run its line boxes.

  A `::before` or `::after` whose `content` isn't `none` is keyed `<path>::before` or
  `<path>::after`, with the same properties and `content`, and no box: the DOM gives it none.
  `filter` is left out, so the `L10-root-inverted` canary proves the pixel comparison alone
  (ADR-0061).

- **L10 sees each run of text as one node.** Frameworks split one run of text into DOM text nodes
  differently. `Price: {price} EUR` is three nodes on React, Solid and Qwik, one on Vue, and Vue
  splits a text branch from the text beside it. Chromium starts each node at a 1/64 px edge, and
  that moves later glyphs by a fraction of a pixel.

  So for the capture (geometry and pixels), every run of adjacent text nodes in the mount root is
  merged into its first node, comments between them included, never across an element. Then they're
  restored: the same nodes, with their data, so a framework's references stay valid (ADR-0044). L7
  already reads a run as one text.

- **L10 never depends on what was repainted before it.** By default Chromium re-rasterizes only a
  repainted rect, rounded out to whole pixels, over the tile's old pixels. So a control that starts
  mid-pixel takes in the anti-aliased corner of the box beside it. That corner then rasterizes one
  level apart. The same DOM was then captured differently after a hover, a press or a keystroke
  repainted one control.

  The parity projects launch Chromium with `--disable-partial-raster`. It rasterizes every repainted
  tile whole, so a capture is a function of the DOM. Firefox and WebKit have no such switch, and
  compare live within their engine (ADR-0066).

  So outside Chromium, `captureVisual` first moves the page to its origin until it stays there, waits
  until the page hovers what lies under the pointer, and repaints the whole page. It puts the scroll
  back after. The message of a capture that differs says what was under the pointer (ADR-0191).

- **L10 waits for a slow page.** One time budget covers all of a capture's measurements and
  screenshots: 30 seconds, or half of the time its test has left, whichever is less. So a busy
  machine doesn't fail a capture that's only slow, and captures that never settle still fail before
  their test's own limit. L7's accessibility snapshot and `toHaveAriaTree` get a budget of the same
  size, each its own.

  A capture that fails this way is `unstable`, and its message starts with the case and scenario,
  like `button/basic/initial`. It then says that the capture ran out of its time, with Playwright's
  own error, or that no two screenshots in a row were identical.

- **L10 follows the environment.** In Chromium, in CI and in the baseline environment (the
  Playwright image `pnpm test:baselines` runs, `BASELINE_ENVIRONMENT`), it compares with the
  committed `__expected__/geometry.<name>.json` and `__screenshots__/<name>-chromium-linux.png`.
  Only that environment writes them.

  Elsewhere, any Linux host and any run in Firefox or WebKit included (CI too, `UF_BROWSER`), it
  compares each target with the reference's capture from the same run. It records the reference's
  own L10 as a skip, since nothing was compared.

  Pixels differ between hosts, and so does geometry once a case has form controls (a text input is
  160px wide on macOS and 200px on Linux). The font audit walks the user-agent shadow roots and
  generated content, so a `<textarea>`'s text is checked too.

- **L10 names a reference that didn't finish.** A follower with no capture to compare with fails
  `missing-reference-capture`, unless the case's reference has a browser project in the run that
  didn't finish the case's spec file. The setup file reports each finished file through
  `ufSpecFinished`. Then the follower's L10 is `skip(reference not run: <project> …)`, and the
  summary reports one problem for that project, with the errors Vitest reported outside every test,
  in place of one per cell (ADR-0091).
- **L10 is one code path for cases and examples (ADR-0087).**
  `captureAt(context, request, location)` in `./node` runs the font audit, the capture, the policy
  and the comparison at a `CaptureLocation`. A location holds the baselines, where the reference
  publishes its live capture, where a failure's images go, where every capture goes (none for a
  case) and the command that writes the baselines.

  `ufVisualCapture` builds a case's location (`caseCaptureLocation`), and
  `@unframework.dev/visual`'s `ufExampleCapture` an example's. In the browser, `captureVisual`
  (`./harness`) takes the command it sends to, `ufVisualCapture` by default. A failed comparison's
  result carries its geometry `deltas`, and a location that keeps every capture its `capture` path.

- **`describeTargets`**, **`currentTarget`**, **`allowConsole(pattern, reason)`** (for the current
  test, every matching message, whatever the pattern's flags), and
  **`registerTarget(target, mount, { events? })`** for the per-target setup files (`events` reads a
  stub component's declared events, which no compile reports).
- **The mount contract** (`@unframework.dev/codegen`'s toolchain types): `MountOptions.on` holds a
  listener per declared event, by the source's name, and `MountOptions.events` the events' payload
  shapes. Each adapter passes the listeners as its framework's consumer would: React's and Solid's
  `onChange`, Vue's `onChange` beside the props, Svelte's `onchange`, Angular's
  `outputBinding("change")` with the payload spread back by its shape, Qwik's `onChange$` QRL, none
  on Astro. It keeps them across `rerender`.

  `MountedComponent.interact(action)` runs a user's action the framework's way.
  `MountOptions.renderCommand` is how a host outside Vitest reaches a server render (Astro's,
  ADR-0088). The test projects leave it out. So Astro's adapter calls its Vitest command.

## Writing a spec

Every spec of the corpus follows these rules. L8, L9 and their canaries rely on them (ADR-0043,
ADR-0050), and `harness/cases.ts` checks the ones a spec's text shows:

- Every test calls `expectParity` (after its interactions, if it has any), then asserts at least one
  positive fact about what it rendered, through the view's queries
  (`await expect.element(view.getByText("…")).toBeVisible()`, `view.getByRole(…)`). It checks emits
  with `view.emitted`/`view.events`. A test without assertions fails L8 (`expect.requireAssertions`
  in the browser projects).

  A test that only asserts absence (`not.toBeInTheDocument()`) passes even when the component
  renders nothing, so it proves nothing. A test that requires nothing asserts first through a
  locator (`expect.element`, `expect.poll`), so a render of nothing fails it as a query that finds
  nothing.

- An assertion reads the page once. The view settled after its mount and after each step, so
  `expect.element` finds its element and runs its matcher one time (ADR-0189). A spec that waits on
  work the framework doesn't know of names its wait: `expect.element(locator, { timeout: 5000 })`,
  or `expect.poll`.

- A test asserts after `expectParity`. Between a step (a `view.user` action, a `rerender` or a
  `clock.tick` of a mounted view) and the `expectParity` that compares it, it asserts nothing. It
  ends with no step uncompared.

A step that acts on what an earlier step's handler alone renders, or follows a submission or a
link a handler must prevent, comes after an `expectParity` of the earlier step. So a step whose
handler is missing fails L9 before a later action or assertion can abort the test.

- A test declares `requires: ["interactivity"]` (and any option capability it relies on) when an
  expectation depends on client code: an action, an emit, a mounted state that a lifecycle hook, a
  watcher or `watchEffect` changed, or state or consts surviving a rerender.
- At least one test of a case checks a scenario before it acts, and requires nothing. The exception
  is a case whose mount-time client code changes the DOM. Then every test requires `interactivity`,
  the server render (L6) checks a static target, and `case.json` says why in its `requires` note.
- A spec acts only through `view.user`: never `userEvent`, `page` or a locator's own actions, which
  bypass the adapter, the settling and the trace.
- A test whose component starts an interval mounts with `{ clock: true }` and moves time only with
  `view.clock.tick(ms)`. Each tick's work is then a step of its own on every target, however loaded
  the machine. Any other timer runs in real time. A spec that waits for it names its wait, with
  `expect.element(locator, { timeout })` or `expect.poll`, and a fixed wait only proves that nothing
  more happens (after an unmount).

  No `expectParity`, step or action comes while such a timer that changes the DOM or emits can fire.
  The timer starts from an action after the first `expectParity`, and stops (or the view unmounts)
  before the next.

- A DOM read that feeds state or an emit reads what layout doesn't decide (`textContent`,
  attributes, `value`, `document.activeElement`), never geometry.
- A spec asserts the focus inside a list only where the focused row keeps its place: a browser blurs
  a moved element, and only React puts the focus back (ADR-0096). A reorder or a replaced item keeps
  a row's element and typed text everywhere, so a spec that checks them requires `keyed-identity`.
- Specs never branch on the target (`currentTarget()`). Every target runs the same checks.
- Test names and scenario names are unique in the case. Scenario names are kebab-case string
  literals, and a scenario with an SSR twin mounts with `mountScenario`. The summary fails a target
  whose tests check other scenarios than the reference's, test by test.
- Assertions go in the test body. A spec needs no hooks. One of its `afterEach` hooks that throws is
  recorded as L8.

## Setup files

- **`@unframework.dev/testing/setup`**, loaded first by every browser project: the bundled Inter
  font as "UF Test Sans", the motion and caret reset, the startup assertions, console capture and
  cleanup. The startup assertions check DPR 1, reduced motion and the case's color scheme:
  `case.json`'s `colorScheme`, `light` by default. The file emulates it through `ufColorScheme`
  before anything mounts (ADR-0061). The check reads it again for at most 5 s, since Firefox can
  apply it late (ADR-0081).

  Console capture is recorded as **L13** for every test of a case, plus the adapter's server-side
  console, at mount and at each rerender. Cleanup is the unmount, then the real intervals back if a
  view had a clock.

  The capture starts when the file loads and discards nothing. A message logged while the modules
  evaluate or in a `beforeAll` hook fails the next test, marked as logged before it. The console is
  judged after the unmount's scheduled work has run. A message after a file's last test fails the
  file.

  It makes every `expect.element` that names no wait read the page once (ADR-0189). One that names
  only an `interval` waits the project's `expect.poll.timeout`, and the project must set it.
  Otherwise Vitest 5 would wait for the whole test's timeout.

  After L13 it records **L8**, the spec's own behavior. L8 fails with the test's own errors (its
  assertions, its hooks, Vitest's "no assertion" error, a failed unmount), but not with a `LayerFailure`.

  Then it fails the test with one error holding every other failed layer (L8's errors Vitest reports
  already). When L8 is quarantined, the test's own errors are removed from its result. The result
  then passes unless another layer failed. An `aroundEach` judges a test whose afterEach hooks a
  throwing spec hook stopped.

  Before each test it skips one whose `requires` names a capability the target lacks, recording why
  on every browser layer (above). It installs a navigation guard. A bubbling listener on `window`
  prevents a form submission or a link the component doesn't prevent, and runs after every
  framework's. The submission or link then fails L8 at the next settle, rather than taking the spec
  file's frame away.

  After each test it fails L9 with the steps no `expectParity` compared. It resets the input for the
  next test (`ufResetInput`: the mouse to the frame's corner, the keys released, the focus blurred
  and the frame focused again). It registers the matchers above.

- **`@unframework.dev/testing/<target>`** (`react`, `vue`, `svelte`, `solid`, `solid2`, `angular`,
  `qwik`, `astro`): registers `@unframework.dev/target-<target>/toolchain/client`'s mount adapter.

## Node (`@unframework.dev/testing/node`)

- **The write policy** (DESIGN §4.4), as plain functions every driver shares:
  `settleArtefact(path, actual, context)` and `settleArtefactDirectory(dir, files, context)`. Check
  mode compares and never writes. In update mode owners and the reference target write, and
  followers compare against what the reference wrote in the same run (a per-run ledger).

  A case's `case.json` may name its own reference (`reference`, ADR-0057). That target writes the
  case's shared artifacts and its pixels, and publishes its live capture. Its scenarios are the ones
  every target's must check (`caseReference`, `sharedArtefactContext(harness, target, case)`). Its
  projects run after the run's reference and before every other target (`groupOrder`'s
  `caseReferences`).

- **The run:** `resolveHarnessMode` reads `UF_UPDATE`, `UF_PIXELS`, `UF_CANARY`,
  `UF_BASELINE_ENVIRONMENT`, `UF_BROWSER` and `UF_FRAMES` (`clock` or `real`, ADR-0159). It refuses writing in CI, and writing the visual
  baselines outside `BASELINE_ENVIRONMENT`. With `UF_BROWSER=firefox` or `webkit` it compares pixels
  live, in CI too, and refuses writing anything, since every committed artifact is Chromium's
  (ADR-0066).

  `createHarnessRun` creates the context provided to every project as `ufHarness`. Each run's
  scratch output is its own directory, so concurrent runs never clear each other's. An L10
  quarantine entry that names `pixels` applies only in runs of that pixel mode. A browser layer's
  entry that names a `browser`, `firefox` or `webkit`, applies only in runs of that engine
  (ADR-0191).

  In Firefox and WebKit, with live pixels, `groupOrder` gives each browser project a group of its
  own: the reference at 1, then `caseReferences`, then each other target in the order of the target
  list it takes (ADR-0081).

- **Browser commands:** `browserCommands` holds `ufArtefact`, `ufAriaSnapshot`, `ufVisualCapture`,
  `ufFocus`, `ufInput`, `ufResetInput`, `ufColorScheme` and `ufComponentEvents`. `ufArtefact`
  settles `dom.`, `aria.` and `trace.<name>.*`, and a trace with no contents is one that must not
  exist. `ufInput` is one input of a `view.user` action: a hover, a mouse button's press or release,
  a wheel step, a key's press or release. `ufColorScheme` is Playwright's `emulateMedia` with the
  case's `prefers-color-scheme`.

  `ufComponentEvents` answers from the compiles a project's unplugin reported to
  `recordCompiledModule`, for the case's only source or the one its `case.json` names as `main`
  (ADR-0057). `parityBrowser({ name, commands, browser })` is the deterministic Chromium every
  parity project runs: 800×600 at DPR 1, `--font-render-hinting=none`, `--disable-partial-raster`,
  light scheme until a case opts into dark, reduced motion, a 5 s action timeout.

  `browser: "firefox"` or `"webkit"` runs that engine in the same context, without Chromium's
  switches. L10 skips its font audit there (`FONT_AUDIT_SKIP`), since the audit reads CDP. A
  target's command may not take one of the testing API's names.

- **Layers:** `checkLayers(task, subject, { L1: () => …, L2: … })` runs checks, records each outcome
  and throws one error with every failure (`expectParity` records the same way without throwing). A
  check skips only by returning `{ skip: reason }` with a reason. A failure the quarantine covers is
  recorded as quarantined. A pass under an entry is recorded as a pass, since a quarantine entry is
  judged per (case, target, layer) cell, over every test that records it.
- **The parity matrix:** `ParityReporter` writes `parity-matrix.<run>.json` (version 6). It holds
  each project's cells and parity scenarios, and each test's, by its name without the target
  (`testKey`): the scenarios it checked, or why it was skipped by capability or ran against a
  stand-in (`tests`). A test that stopped at a quarantined assertion names its issue (`stopped`), and
  the summary excuses its scenarios. It also holds what a test file recorded after its last test, the run's mode,
  its reference target and when it ended.

  It fails the run when a selected project collected no tests, when a test was skipped without
  recording why, and when two tests of a case share a name. Once a run has every record of a cell,
  it fails on a stale quarantine entry too.

  A run of some projects replaces exactly those projects' records in earlier matrices. A filtered
  run (files, test names, tags, `--changed`, `related`, watch mode) or a shard replaces nothing. A
  shard covers its projects in full only together with shards 1 to n of the same selection and
  count, with no other filter. The summary then also fails a project no shard collected a test of.

  `writeSummary` merges the partial matrices into `parity-matrix.json` and `parity-matrix.md`, or
  `parity-matrix.<engine>.*` for `browser: "firefox"` or `"webkit"` (`summaryName`).
  `isPartialMatrixFile` never reads those back. The merge takes each project's cells from its last
  run, lists the runs and judges every record by the newest run's quarantine. Then it appends the
  Markdown to `$GITHUB_STEP_SUMMARY`.

  In CI (or with `requireComplete`), a project that didn't run, or that only filtered runs or an
  incomplete set of shards ran, is a problem, not a partial run. `since` restricts it to the runs
  that ended since a time. A target whose tests check other parity scenarios than the reference's,
  test by test, is a problem too, judged like the missing cells (every target runs the same spec).
  The exception is a test it skipped by capability or for want of output, or ran against a stand-in.

  A skip on a live layer must name a capability the target lacks (`requires <name>: …`, the name one
  of `SummaryExpectations.capabilities`) or a mechanical cause. The mechanical causes are no output,
  no spec, the live reference, a component that didn't render (L6) and no scripted interaction. No
  output is `compile errors: no output` for the layers of a compile with errors, and
  `no output: <the expected errors>` for a browser test of such a case. No spec is the browser
  layers of a diagnostics case its target has output for.

  A live layer only one project records (`SummaryExpectations.recordedOnlyBy`) reads
  `skip(not in this run)` in a run without that project in full, unless every project must have
  reported. The Markdown lists each test a target skipped, by capability or for want of output, or
  ran against a stand-in, under its case's table.

## Normalization (`@unframework.dev/testing/normalize`)

`normalizeHtml(html, { target })` turns any target's HTML into one canonical text (plan §7.5). A
`class` with no token and a `style` with no declaration go, and so does a declaration with an empty
value. Declarations are sorted by property unless the order of two of them decides what renders
(`@unframework.dev/ir`'s `cssPropertiesOverlap`: the same property, a shorthand and its longhand, a
flow-relative longhand and a physical one), since frameworks disagree on these even with themselves
(ADR-0044).

Class tokens keep their duplicates. A doubled class means a broken merge. A boolean attribute's
`="true"` is written empty on Qwik only. Qwik's client writes an attribute that is on that way.

With `engine: "firefox"` or `"webkit"`, a declaration that engine spells its own way takes Chromium's
spelling (rule 3b, ADR-0081, ADR-0191). The browser API passes the run's engine. Without one, and in
Chromium, nothing is rewritten, and a value that differs still differs:

| Engine          | It writes                                                        | Chromium writes                   |
| --------------- | ---------------------------------------------------------------- | --------------------------------- |
| Firefox         | `-moz-box-orient: vertical`                                      | `-webkit-box-orient: vertical`    |
| Firefox         | `outline: red solid 1px`                                         | `outline: 1px solid red`          |
| Firefox, WebKit | `font-family: Open Sans, serif`                                  | `font-family: "Open Sans", serif` |
| WebKit          | `-webkit-text-stroke-width: 1px; -webkit-text-stroke-color: red` | `-webkit-text-stroke: 1px red`    |
| WebKit          | `line-clamp: 2 -webkit-legacy`                                   | `-webkit-line-clamp: 2`           |

Only the named target's framework noise is removed. Angular's hosts go only from Angular's output.
Qwik's `preventdefault:`, `stoppropagation:` and `capture:` dispatch attributes go only from Qwik's
output. So do its `q:template` elements, where its server render keeps a slot's unclaimed fallback.

Qwik's `<style q:style>` elements go too, where its server render writes a `useStyles$` sheet that its
client writes in `<head>`. So does its empty `<script hidden>` with only its own attributes, where
its server render writes the visible task of a component that renders no element.

React's stale `checked` and `selected` attributes go only from React's output. The space
Playwright's ARIA snapshot puts at an Angular host goes only from Angular's snapshot. Without a
target, nothing is noise.

On every target, the markup of a control's initial state is left out where its live state, a `uf:*`
pseudo-attribute, says the same (rule 4d). That covers an `<input>`'s `value` that equals its
`uf:value`, an `<input>`'s `checked` where `uf:checked` is `"true"`, an `<option>`'s `selected`
where `uf:selected` is `"true"`, and a `<textarea>`'s text that equals its `uf:value`. They go since
each repeats the state (react-dom writes a controlled control's state as markup, and Vue's `v-model`
doesn't). Markup that differs stays (ADR-0058).

On React only, a `checked` or `selected` goes wherever its `uf:*` state is there, whatever it says
(rule 4e), since react-dom writes a box's first state as its attribute and never updates it. The
state still compares.

On Angular only, the view takes the ARIA snapshot with each host set to `display: inline`, so the
host adds no space. Then it puts the hosts' `style` back. A host among flex or grid items stays as
it is (`inlineHosts`, ADR-0060). So does a host that holds a list box, in Firefox, which would draw
the active option's ring on another option from then on (ADR-0191).

Generated ids are the compiler's `uf-id-…` ids, by provenance (the analyzer rejects an authored id
or reference with the prefix). Each one, a `uf-id-` and the characters the frameworks' ids use, is
renamed `uf-id-1`, `uf-id-2`… by first appearance wherever it appears. That covers every attribute
value (a radio group's `name`, a `data-*` value, an idref, a `#id` URL) and every text node. The
ARIA snapshots and payloads of the same step take the DOM's renaming (ADR-0049).

An author's suffix (`${id}-1`) makes another id, so two ids that collide on one target still differ
from the reference. Authored ids are never renamed. Whitespace collapses as Chromium lays it out,
rubies and bidi isolates included. A whitespace text that collapses away beside a ruby stays,
printed as `""`, since Chromium's ruby layout still sees it.

Where a table-internal box (a bound `display: table-cell`, say) sits in an inline box, Chromium
wraps it in an anonymous inline table. The model doesn't build that table, so that line keeps its
whitespace as written. That means outputs that write it differently differ.

The static reading takes `display`, `position`, `float`, `unicode-bidi` and `white-space` from the
inline style and the user-agent defaults. On a live subtree, `normalizeDom` takes them from
Chromium's computed styles instead, so a stylesheet counts. The exception is where Chromium computes
a value the element doesn't lay out by (a replaced element or `<br>` computing `inline`, `<wbr>`,
SVG children, raw text, a `<textarea>`'s value, a `<select>`'s `white-space`), ADR-0061.

`serializeDom` and `normalizeDom` read a live subtree, form-control state included. They mark the
element that has the focus `uf:focused` (Playwright's default ARIA snapshot never shows it), so L7
and L9 see where the focus is. `normalizeDom` throws on a live element, attribute or text that the
HTML parser would rebuild differently (an SVG child created in the HTML namespace, `viewbox`, a
table row without its `<tbody>`, a carriage return).

## Tests

`pnpm test` runs the unit tests in Node, the DOM tests in Chromium, and then the parity suite
(`test/parity/`). The parity suite runs the browser API end to end against a framework-free stub
target, with its own committed artifacts and the corpus's `requireAssertions`.

Its self-tests that expect a layer to fail consume the failure with
`expectLayerFailure(layer, pattern)` (`src/browser/behaviour.ts`). It isn't exported, since a corpus
spec quarantines a known failure instead. The `stub/behaviour*` cases prove L8's pass, failure,
quarantine, staleness and assertion rule, and `test/behaviour.test.ts` reads the matrix they make.

A stub with `setup` has behavior: listeners that change its DOM and emit its declared `emits`.
`stub/interactions` proves `view.user`, the settling, `emitted`/`events`, payload copies, focus, the
navigation guard, L9's pass and skip and a step left at the end of a test. It proves the settling
after each input too, against a stub whose render comes in a later task, as Angular's. A stub's
`settle` waits for its scheduled work.

`stub/engine-input` proves what the harness evens out between the engines' input and captures. It
runs in Chromium, so each test stages what the other engine does (ADR-0191).

`stub/trace-mismatch` proves an L9 diff and a stale trace. `stub/requires` proves a capability skip
(the stub lacks a list box), and `test/interactions.test.ts` reads it in the matrix. The DOM tests
also run Astro's mount adapter, whose rerender needs the toolchain's render command
(`vitest.config.ts`). `UF_UPDATE=1 pnpm exec vitest run --config test/parity/vitest.config.ts`
rewrites the artifacts.

The `stub/matchers` case proves each matcher passes and fails with its message, and that Vitest's
own `toMatchAriaInlineSnapshot` still behaves as Vitest's once the setup has run.

`test/project-plugins.test.ts` runs the fixture projects under `test/fixtures/` with their own
Vitest, as `unframework test` does. In `project-plugins`, the component imports
`virtual:uf-fixture`, and only the plugin its config's `vite` names serves it. It passes on all
seven targets with no declaration file. `no-project-plugins` is the same component with no plugin,
and it fails to resolve the import.

`test/project-vite.test.ts` covers the calls, the merge, the refused keys, the failures and the
declaration file, on throwaway projects. One of them runs on seven targets under
`test/fixtures/.config-*`. Their expectations come from `unframework test --update`, run in the
fixture's directory.
