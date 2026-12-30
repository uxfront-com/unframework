# @unframework.dev/visual

Visual parity and the preview for a project's examples (plan §8.6, ADR-0087, ADR-0088). It finds
every `*.example.uf.tsx` file and renders each on every target in Chromium. Then it compares each
target's geometry, computed styles and pixels with the reference target's, live or against
baselines committed beside each example. Each run writes `report.json`, an image of every capture
and `report.html`, a page that shows them.

`unframework preview` shows every example and component side by side on every target while you
work, and `unframework preview build` writes the same as a static site (below).

```sh
unframework visual [--target <t>]... [--baseline | --live] [--update] [--out <dir>]
```

The umbrella's bin registers the command. It loads `./cli` only when the command runs, since
`@unframework.dev/cli` sits below this package in `LAYERS` (ADR-0086). The docs page is
`apps/web/content/docs/4.tooling/6.visual.md`.

| Exit code | Meaning                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 0         | Every example matches on every target.                                                                                                      |
| 1         | An example differs on a target, never captured on one, or declares props (UF7011).                                                          |
| 2         | A usage error, `--update` outside the baseline environment, a run directory it can't empty, no example, or a configuration that won't load. |

## Examples

An example is a `*.example.uf.tsx` file whose default export takes no props. `discoverExamples`
finds them under the root at any depth and sorts them by id. An example's id is its path from the
root without the suffix (`examples/Buttons`). It skips `node_modules`, `dist`, dot directories and
the run directory.

`checkExamples` compiles each one with no target and reports UF7011 at the props parameter of a
default export that declares props. It reads the types a component imports from other files, so a
prop such a type declares is no error. It leaves an example that doesn't compile to the run, and the
run fails it on every target with the error. It throws for an example with no default export.

Each example also has a `category` and a `title`, and `discoverExamples` derives both from its
path (ADR-0110). The category is the directory's name in title case, or its parent's when the
directory is `examples`. The title is the file name in words, without the category's own words in
front.

For example, `src/components/button/examples/ButtonColors` is `Colors` in `Button`. An
example at the root, or in a root `examples/`, is in `Examples`.

The preview's catalog reads the doc comment on each example's default export
(`readExampleMetadata` in `src/examples.ts`). The comment's text is the `description`, and
`@category` (groups split on `/`), `@title` and `@order` (a finite number) override the derived
values. It reports UF7012, a warning, at each tag that's empty, not a number or given twice. The
example keeps the derived value for that tag.

The preview sorts the examples by `order`, those without one last, then by title, then by id.
`unframework visual` reads only the comment's `@requires` (ADR-0137), with
`readExampleRequirements`. So the preview's tags change no capture and no report, and the preview
ignores `@requires`.

`@requires` names the capabilities a state of the example needs, separated by whitespace, like
`@requires interactivity`. The run passes them to the example's test as `requires`, so the setup
file skips it on a target whose cell for one of them is unsupported. An empty tag, a name that's no
capability, or the tag given twice is UF7012 at the tag, and the example requires nothing.

`@layout` gives the example's `layout` in its frame (ADR-0114): `none`, or flex words like
`column align-start gap`. In those words, `gap` is `1rem` on a scale from `gap-xs` to `gap-xl`. A
malformed value is UF7012 too, and the preview centers that example.

`@controls` names the props whose controls start at the value the example sets (ADR-0186), as
`<Component>.<prop>` words separated by whitespace, like `@controls Button.variant`.
`readControlsTag` in `src/examples.ts` reads it for the preview's catalog and for its rewrite. An
empty tag, a word of another shape or the tag given twice is UF7012 at the tag, and it then names
nothing.

`exampleBaselines(example)` gives the baselines beside it:
`__screenshots__/<name>-chromium-linux.png` and `__expected__/geometry.<name>.json`, in the example's
directory.

## The run

`runVisual({ root, targets?, pixels?, update?, out?, env?, stdout? })` resolves to
`{ exitCode, report?, reportPath?, diagnostics }`. It:

1. Refuses `--update` with live pixels, and outside `BASELINE_ENVIRONMENT`, before it writes
   anything. These throw `VisualUsageError`, and the CLI reports it with exit 2.
2. Checks the run directory: never the root or a directory above it, never one that holds
   `.unframework/specs/` or lies in it, and never a non-empty one that no earlier run marked with
   `.unframework-visual`.
3. Discovers the examples, reads each one's `@requires` and checks them. UF7011 stops the run
   with exit 1, and UF7012 is a warning in `diagnostics`.
4. Writes one case per example under `.unframework/specs/` (`writeSpecs`): a `visual.test.ts` that
   calls `captureExample` from `./browser`, and a `case.json` whose `main` is the example.
5. Builds `defineTestConfig({ root, pixels, include })`, keeps its `browser:<target>` projects,
   and gives each the `ufExampleCapture` command and the run's `ufVisual` context. It keeps this
   package out of Vite's dependency pre-bundling, as the testing package is.
6. Empties the run directory, once the configuration has loaded, so a run that can't start keeps
   the last report.
7. Runs them with Vitest in this process. So the command's captures reach the report. Then it
   writes `<out>/report.json` from the captures and each test's result, and `report.html` beside
   it (`renderReport`). It then prints a line per example, then the paths of `report.json`
   (`report:`) and `report.html` (`page:`).

`./browser`'s `captureExample(id, caseId, component, requires?)` declares one test, with the
example's `requires`. The test mounts the
example, settles it and captures it with the testing package's `captureVisual`, sent to
`ufExampleCapture`. It fails with L10's message when the capture fails.

`ufExampleCapture` locates the capture at the example (`exampleLocation`) and runs the testing
package's `captureAt`. So the font audit, the policy and the comparison are L10's own, and there's
no image code here.

Its location writes each target's capture to `<out>/<id>/<target>.png` and publishes the
reference's live capture there. When a comparison fails, the location leaves what the comparison
got to in `<out>/<id>/<target>/`: `actual.png` and `geometry.actual.json`, then `reference.png`, and
`diff.png` when the two images are the same size. The command records which of them exist for the
report. A missing baseline fails `missing-artefact`, naming `unframework visual --update`.

## The report

`report.json` is a `VisualReport`, version 1, built by `buildReport`:

- `pixels`, `update`, `reference`, `targets` and `passed`.
- `examples`, each with its `id`, its `file` relative to the root, its `requires` when it declares
  any, and one cell per target, in the run's order. A cell has `target`, `role`, `status`
  (`passed`, `failed` or `skipped`), `outcome` (L10's, `not-captured`, `test-failed` or
  `requires-capability`), `message`, `diffPixels` (`null` when none were compared),
  every `geometry` delta and `images`. The `images` are relative to the report: `capture`, and for
  a failed comparison each of `actual`, `geometry`, `reference` and `diff` it left.

A cell with no capture fails as `not-captured`, with its test's errors, the example's compile
errors first. A cell whose capture matched fails as `test-failed` when its test failed after it,
as the setup file judged it (L8, L13). A follower whose reference never finished the example fails
`reference-not-run` (ADR-0091), and a cell captured twice fails too. That means a cell passes only
when its own comparison and its test did.

A cell is `skipped`, as `requires-capability`, only when its test was skipped for a capability its
example declares. Its message is the skip's reason, `requires <capability>: <the target's reason>`.
Any other skip fails the cell as `not-captured`, with the skip's reason. `passed` holds when every
cell passed or was skipped, and the run exits 0 then.

## The report page

`renderReport(report)` returns `report.html`: a whole page, with its styles inline and no script,
that names each image by the path `report.json` gives it. So it opens from `file://` with no
server and makes no request but those images. It holds:

- A header with the run's status, the count of failed and skipped cells, the pixel mode, the
  reference and the targets.
- For each example, a grid with one cell for each target of the run, in the run's order: its
  capture, or `actual.png` when it left no capture, its target, its role, its status and its
  outcome. A skipped cell shows its reason in place of an image. The grid holds seven cells
  across from 70rem and wraps below that.
- For each failed cell, a section with its message, a diff overlay and its geometry deltas. The
  overlay is a radio group over one frame that stacks the cell's `reference.png`, `actual.png` and
  `diff.png`. So the arrow keys switch it. It offers only the images the cell left.

  The section names the files the cell didn't leave. The delta table lists the first
  `MAX_DELTA_ROWS` (100) deltas, with the node's path, the property and both values, and names the
  total when it holds more.

`renderReport` escapes every value and encodes every path segment by segment, so a path in the
report stays a relative file.

## The preview

`unframework preview [--target <t>]... [--port <n>]` (`./cli`'s `preview`) runs `startPreview` and
prints the shell's URL and each target's origin. It runs until SIGINT or SIGTERM, then closes
every server and exits 0. It exits 2 on a usage error, nothing to show or a configuration that
won't load. The docs page is `apps/web/content/docs/4.tooling/7.preview.md`.

`startPreview({ root, targets?, port?, toolchainDirs? })` resolves to
`{ url, frames, diagnostics, close }` once every server listens (ADR-0088). Its `diagnostics` hold
UF7012 for each malformed tag in an example's doc comment, and for each prop its `@controls` names
that can't start a control. The command prints them to stderr:

- **One Vite dev server per target** (`src/preview/servers.ts`), on `127.0.0.1` and a port the
  system picks: the preview's plugin, the unframework plugin and the target's `vite("browser")`
  fragment (`loadToolchain` from the testing package's `./config`). The project's `vite` config
  for `mode: "preview"` merges in after them, with the testing package's `withProjectVite`, its
  plugins first (ADR-0104). The toolchain gets the pass-through declarations and the project's
  plugins. `targetServerOptions` reads the config, and `targetServerConfig` builds a server's
  configuration without starting it.

  That plugin serves the frame page at `/__uf/frame`, its module and an empty `vitest/browser`.
  The module mounts the selection with the target's adapter (`toolchainClientFile`) and loads each
  entry lazily. A target that renders on the server (`renderCommandName`, Astro's) gets
  `POST /__uf/render`. That route runs the command, and the frame passes it to the adapter as
  `MountOptions.renderCommand`.

  Vite's `oxc` transform is set so Analog's Angular plugin leaves it on. Each server's cache is
  `node_modules/.vite/uf-preview-<target>`, and the package is kept out of pre-bundling.

- **The shell** (`src/preview/shell.ts`) is a static page served at `/` on `port`, any free one
  by default, with no build and no dependency. Its sidebar holds two ARIA trees with a filter: the
  examples by category and the components (`readCatalogue`: the default export of each `.uf.tsx`
  under `srcDir`).

  Its canvas shows one labeled iframe per target, all or one at a time. A docked panel holds the
  controls: each prop's name above its field, a short choice as a row of segments, a dot and "
  (changed)" on a field that left its first value, a count and a **Reset** on each group, and a
  status line with **Reset all**.

  The dot is a button that resets its field alone (ADR-0141). A button in the panel's heading
  collapses it to a 36px rail. The shell keeps the selection in the URL's hash, follows
  `prefers-color-scheme`, and keeps a theme the reader picks and the panel's state in
  `localStorage`, read before the first paint.

- **The protocol** (`src/preview/protocol.ts`): the shell sends `render` messages, `{ seq, entry,
  props }`, and each frame (`./frame`, `src/preview/frame.ts`) answers `ready` on load and
  `rendered` or `failed` with the `seq`. Each side checks the other's origin and window.
- **Embeds** (ADR-0112): the shell's server also serves `embedPage` (`src/preview/embed.ts`) at
  `/embed.html`, and 404s every other path. `embed.html?example=<id>&target=<target>` checks both
  against its own lists (`EmbedData`: the frames' `{ target, src }` and the examples' ids). Then
  it `location.replace`s itself with that target's frame page and `?example=<id>`, or shows why it
  can't, as text.

  A frame with `example` and no `shell` parameter is standalone: it renders `example:<id>` once
  with no props, through the same `render` as the shell's frames, adds no message listener and
  posts nothing. A failed render, an unknown id included, replaces the page with its message. Any
  `shell` parameter keeps the shell's path. Each frame's caption in the shell links the selected
  example's URL on its target (**Open**), and hides it for a component.

- **An embed's options** (ADR-0116, ADR-0141): `controls=true|right|left|bottom`, `collapsed=true`,
  `theme=light|dark` and `resize=true` on `embed.html`, read by `embedOptions`
  (`src/preview/embed-options.ts`). The embed page writes it into its script and the frame imports
  it. So both read a URL the same way.

  Any other value shows a message that names the parameter, and so does `collapsed` without
  `controls`. `embed.html` forwards only the options it checked, and the frame checks them again.

  With `controls`, the frame draws the example's groups on that side of it in a shadow root
  (`<uf-embed-controls>`, `:host { all: initial }`), from `FrameOptions.controls`. Each frame
  module carries those by entry key. The frame rerenders on each input through the same `render`.

  `controlKit` (`src/preview/panel.ts`) holds the fields, the segment rule, the changed state,
  **Reset** and **Reset all**, the reference disclosure and the props rule. The shell writes it
  into its page with `toString()`, so the shell's frames and an embed take the same props. A
  failed rerender shows its message in the example's area (`[data-uf-embed-example]`) only.

  With `controls` and no `resize`, the page fits the iframe. A side panel is 288px wide, as tall as
  the iframe, and scrolls apart from the area. Below 640px, or with `bottom`, the area takes the
  space above the panel, and the panel takes at most half the frame.

  With `resize`, the page takes its natural height: no `height: 100%`, and no `min-height: 100%` on
  the container. A side panel counts for at most 420px there (`--uf-pane-height`), and scrolls past
  it. The panel's button collapses it, and `collapsed=true` starts it collapsed. An embed stores
  nothing.

  With `theme`, the frame sets `data-theme` and `color-scheme` on `<html>` before the first
  render. It takes `{ type: "unframework:embed", kind: "theme", theme }` with exactly those keys,
  from its parent window only. With `resize`, it posts
  `{ type: "unframework:embed", kind: "resize", height }` to its parent after the first render and
  on each change of height, deduplicated. Without options, the standalone frame is ADR-0112's.

- **Layouts** (ADR-0114): each target's frame module carries the `layouts` of the examples that
  set one, by entry key. For each new entry, the frame makes a fresh mount container and puts the
  entry's layout, or the centered default, on it as inline style (`layoutStyle` in
  `src/preview/layout.ts`). The frame page sets `html, body { margin: 0; height: 100%; }`. So the
  container fills the iframe.
- **Controls** (`src/preview/controls.ts`, `propControls`): `boolean`, `string`, `number` and a
  union of string literals, as written or resolved from an alias (`ApiMember.literals`), with
  `| undefined` read as optional. Any other prop is listed as not controllable, with a short
  phrase for what its type is ("an object") and the type. An optional boolean or a union with at
  most 4 choices of at most 24 characters together, "Unset" counted where it shows, is a row of
  segments (`controlKit().segmented`). A longer union is a list, and a required boolean a checkbox.

  An optional control starts at the prop's default (`ApiMember.default`, ADR-0140) where it reads
  as a value of its kind, as `PropControl.default`: selected in a choice, and the placeholder of a
  text or number field. Without one, it offers "Unset". A control at its default sends nothing. A
  prop's `@group` tag (`ApiMember.group`) files its control under that group, after the ungrouped
  ones (`controlKit().controlFields`).

- **An example's controls** (`src/preview/instrument.ts`, ADR-0113): the catalog gives each
  example one group per listed component it renders that has a controllable prop, in the order of
  its first instance. A prop that every instance sets is named "Set by the example".

  Each live control is an optional prop of the example, `ufControl<n>`. The servers bind it on
  every instance that leaves the prop unset, through the unframework plugin's `transformSource`.
  The rewrite adds no line break, and `unframework visual` never sees it. An example that declares
  props or doesn't compile is served as written.

  A prop the example's `@controls` names is a live control too (ADR-0186), where every instance of
  its component sets it to the same literal the control can hold. That literal is the control's
  `default` and `initial`, so the panel opens on it and sends nothing. The rewrite binds the
  control on each instance in front of the value it sets, `tone={ufPreview.ufControl1 ?? "warn"}`.

  A name that can't apply is UF7012 at the tag, and its prop is as it is without the tag. On an
  example the preview can't instrument, that's every name.
  `startingControls` decides it for the catalog and for the rewrite, which reads the tag from the
  source it's given.

  A dev server's `exampleTransform` reads the example's components again on each call, so it sees an
  edit to one. A static build's `staticExampleTransform` reads each component once and rewrites each
  example once, for every target (ADR-0179).

- **`close()`** stops the shell and every target's server, then what a toolchain's commands
  started (`toolchain.close`, Astro's render servers). A start that fails closes what it started.
  Its error names each reason with the targets it stopped (`startFailure`), once for the targets
  that failed alike.

## The static build

`unframework preview build [--target <t>]... [--reference <name>=<url or path>]...
[--references-only] [--concurrency <n>] [--out <dir>]` runs `buildPreview` and prints its `diagnostics` (UF7012), its
`unavailable` references and its `warnings` to stderr. Then it prints the site's path, its targets and its references,
and exits 0. It exits 2 on a usage error, an `--out` or a reference by path it refuses, nothing to
show, a configuration that won't load or a build that fails. The docs page's "Build a static
preview", "Compose built previews" and "Deploy" sections cover it.

`buildPreview({ root, targets?, out?, toolchainDirs?, references?, referencesOnly?, concurrency? })` resolves to
`{ out, targets, references, unavailable, warnings, diagnostics }` once every target is built and every render
server closed (ADR-0111):

- **One Vite build per target** (`buildTarget` in `src/preview/servers.ts`), on the config
  `targetServerConfig` gives the dev server, into `<out>/<target>/`: the frame page as the input,
  written as `frame.html`, and its files under `assets/`. Its `base` is `/`, since Qwik's plugin
  refuses a relative one. `experimental.renderBuiltUrl` makes every URL among the files relative.

  The preview's plugin makes the frame page's tags relative too. The builds are development builds
  (`mode: "development"`, with `NODE_ENV` set by `buildTargets` while they run), since React's
  adapter needs `act`. The plugin makes every path under the root, or its repository, relative.

- **Several targets at once** (ADR-0182, `src/preview/parallel.ts`): `concurrency`, else the
  config's `preview.concurrency`, else the machine's available cores. `buildInProcesses` starts
  `src/preview/target-worker.ts` for each target when a slot is free, and that process calls
  `buildTargets` (`src/preview/target-build.ts`) for its one target. The caller's `NODE_ENV` never
  changes.

  Each line a process writes goes to the same stream here, with `[<target>] ` in front. The first
  target that fails stops the others, and the error starts with `<target> failed to build:`. With a
  concurrency of 1, or one target, `buildTargets` runs in this process, with no names.

- **The shell** is `shellPage` written as `<out>/index.html`, framing `./<target>/frame.html`.
  `ShellData.frames` is `{ target, src }`: each frame page's URL. The shell takes the frame's origin
  from it.

  In the static site every frame shares the shell's origin. A frame refuses a shell at any other
  origin (`FrameOptions.staticPreview`) that the config's `preview.shells` doesn't list
  (`allowsShell` in `src/preview/shells.ts`): it sends and takes no message. With `view=examples` in
  its URL, it answers any origin, renders examples with no props and fails a component, whatever it's
  sent (ADR-0183). `withShells` in
  `src/preview/build.ts` writes the list into each frame page of the site, the copied ones included,
  in place of any list they came with.

- **The index** (ADR-0180) is `<out>/preview.json`, a `PreviewIndex` (`src/preview/preview-index.ts`):
  the site's own targets, examples, components and `shells`, and `unlisted: "examples"`, which says
  its frames take `view=examples`. `PREVIEW_INDEX_VERSION` covers its shape
  and the protocol's messages, so a change that breaks either raises it.
- **References** (ADR-0180, `src/preview/references.ts`) are other built previews, read through their
  index and never built again. One by path is copied to `<out>/references/<name>/<target>/`, and its
  entries are written into the page. One by URL stays on its host. The page gets its name and URL, and
  reads its index each time it loads (ADR-0183).

  The build reads that index too, as a check. A URL it can't use is `unavailable`. A host that sends
  no `Access-Control-Allow-Origin` header with it gets a line in `warnings`.

- **The page's own code.** `composeKit` (`compose.ts`) joins the sources by key and sorts them as
  `readCatalogue` does. `indexReader` (`preview-index.ts`) checks every field of an index, since it may
  come from another host. `loadIndex` (`load-index.ts`) fetches one, and says why it failed. The shell
  and `embed.html` carry them through `toString()`, so each reads nothing from outside its body.

  As an index arrives, the shell adds its entries and frames around those already there. It never
  moves an iframe, which would reload it. Every URL it opens on a reference's host carries `load`, a
  token for that load of the page, so the browser never reuses an old `frame.html`.

  The shell names a reference that fails, one whose frame hasn't said `ready` in 30 seconds, one that
  shows examples alone, since its `shells` leaves the page out, and one built by 0.11.0 whose Astro
  frame it leaves out.

- **The embed page** is `embedPage` written as `<out>/embed.html`, beside `index.html`, with the
  same relative frame URLs (ADR-0112). It opens an example of the site itself at once, and reads the
  references' indexes for any other. An embed with `controls=true` on Astro shows
  `STATIC_RENDER_MESSAGE` in its example's area for a changed control, and renders again with
  every control at its default, or after **Reset all** (ADR-0116).
- **Astro** (a target with a `renderCommandName`) is rendered at build time by
  `renderTargetEntries`, through a server in middleware mode. Each entry renders with its initial
  props (`initialProps`: none for an example, a component's required props at their controls'
  initial values). It passes `ToolchainContext.immutable`, since the files don't change while it
  runs, so a styling engine's stylesheet is loaded once for all the renders, and again only if its
  plugin invalidates it.

  Each render is `<out>/astro/renders/<n>.json`, a `StaticRender` (`{ props, html }`, or
  `{ props, error }` for a render that failed). The frame module mounts each entry's recorded
  reference, and the frame's `staticRenders` transport reads its file. Other props fail with
  `STATIC_RENDER_MESSAGE`.

- **`--out`** is `.unframework/preview` by default (`DEFAULT_PREVIEW_OUT`). The build empties it.
  So `checkPreviewOut` refuses the root, a directory above it, and one that isn't empty and has no
  `.unframework-preview` marker (`PREVIEW_MARKER`).

## Tests

`pnpm --filter @unframework.dev/visual test` runs the package's tests in Node, except the
`browser` project below. `run.test.ts` runs a whole visual run in Chromium on
`test/fixtures/differs`. That fixture's example draws a blue box on Vue and a red one on React.

`run.test.ts` checks that the run fails and that the report and its page hold the cell's diff and
deltas. On `test/fixtures/client-state`, seven targets, it checks that a checkbox that starts mixed
is skipped on Astro when its example declares `@requires interactivity`, and still fails there
when the example declares nothing or misspells the capability. On
`test/fixtures/client-state-reference`, whose reference is Astro, it checks that the follower fails
`missing-reference-capture`. The command's tests drive `ufExampleCapture` with a fake browser.

The `browser` project runs `test/**/*.browser.test.ts` in Chromium. `report-page.browser.test.ts`
renders the fixture runs under `test/fixtures/report-failed` (one failed cell on seven targets),
`test/fixtures/report-missing` (cells that left fewer files) and `test/fixtures/report-skipped`
(Astro skipped for a declared capability) to `.output/<fixture>/report.html`,
and the page stays on disk. It checks the grid, the overlay by keyboard, the delta table, the tab
order and axe-core, through the testing package's `toHaveNoAxeViolations`.

`project-config.test.ts` runs the fixture projects under `test/fixtures/project-plugins` and
`test/fixtures/live-fonts*`. It checks that an example that imports a module only the project's own
plugin serves passes on seven targets. It checks that a preview server's resolved plugins hold that
plugin, and that its config refuses the keys the server owns.

It also checks that an example in the system's font fails `font-fallback` without `liveFonts`, and
passes on seven targets once the list names the families that run reported. The example still fails
with another family listed or against baselines.

`preview.test.ts` starts the preview on `tests/e2e/design-system` and loads the shell in Chromium.
It checks seven frames from seven origins, a control that reaches all of them, and that no port
listens after `close()` or after the command's SIGINT. It also opens `embed.html` on the shell's
server for each target. Each lands on that target's server, standalone.

For an embed's options (ADR-0116), `preview.test.ts` opens `controls=true` on each of the seven
targets. It compares each value's render with the shell's frame, Astro's included. It checks the
first field shows whole in an iframe of 300 px, and the panel's button and first control in one of
150 px.

On `test/fixtures/embed` (Vue and Astro), it checks that `theme` recolors a component under
`[data-theme="dark"]` and that a project's global styles leave the panel's styles as they are. On
the same fixture, it checks that the reported height settles with nothing scrolling, before and
after a control changes it.

`preview-catalogue.test.ts` covers the catalog, the controls and the command's arguments.
`embed-options.test.ts` covers `embedOptions` and `controlKit`'s props rule, and
`preview-panel.test.ts` its segment rule. `preview-panel.browser.test.ts` covers a field's default,
"Unset" and what it sends.

`frame.browser.test.ts` runs `startFrame` standalone with a recording mount: the mode set before the
first mount, the panel's rerenders and a failure in the area alone, the theme message's filter, and
a value the frame doesn't take. It also covers each side, the stacking below 640px, the height a
side panel reports and `collapsed`. `preview-shell.browser.test.ts` covers the shell's collapsed
panel, its stored state and a field's own reset.

`preview-build.test.ts` runs `unframework preview build` on `tests/e2e/design-system` once, into a
temporary directory. It serves the site under `/sub/` with a server that only maps URLs to files.
Then it checks, in Chromium, seven frames from the shell's origin, every example rendered on every
target, Astro's frame equal to the dev preview's, and a changed prop failing Astro's frame with
the static message.

For embeds, it opens `embed.html` on each target alone and compares the example with the shell's
frame. It frames all seven from a second origin that posts each a render and hears nothing back.
It checks the message for each missing or unknown value, and for each option's bad value on the
embed page and on a frame.

With the options (ADR-0116), it checks that a plain embed forwards none. Then it checks that
`controls=true` shows the catalog's groups on seven targets, renders each value as the shell's
frame does, leaves the example's DOM and styles as they are and keeps Astro's panel on a failed
render. It checks that the panel and its first field fill an iframe of 300 px, and that the
panel's button and first control show in one of 150 px. It checks that
`controls=left&collapsed=true` reaches the frame, which starts collapsed with the panel on the left.

It checks that the theme message from a second origin changes the mode in place, and that one from
another window, of another shape or to an embed without `theme` changes nothing. It checks that
`resize=true`, alone and with controls, settles on a height below the iframe's first 1000 px with
nothing scrolling.

It also checks that the site holds no path of the machine, and the command's exit 2 on a bad
argument and on each `--out` it refuses. On `test/fixtures/astro-throws`, it checks a render that
fails at build time. On `test/fixtures/engine-sheet`, it checks that Astro's renders share one load
of a styling engine's stylesheet. On `test/fixtures/metadata`, it checks that the command prints
UF7012 and still exits 0.

`preview-references.test.ts` builds `test/fixtures/references` one target at a time and composes the
results, by path and by URL from other origins. It covers which references each combination of
options applies, which origins a copied frame answers, what the page says of each way a host can
fail, a preview built by 0.11.0, and each index, path and URL the build refuses.

`preview-parallel.test.ts` builds `test/fixtures/parallel`, whose plugin records each target's
process. It checks that a parallel build writes the files that one after another does, the name on
every line, what a target that fails or is killed does to the others, and which setting wins.
