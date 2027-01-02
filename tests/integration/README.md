# The integration corpus

This is the verification machine of plan §7. Every case is a `.uf.tsx` input, or a main input
with its children and harness parents, compiled to all seven targets, and every output is checked
by the same expectations: one expectation, verified seven times. A feature is done when its cases are green on every target, not when it emits code.

```sh
pnpm test                 # everything, from the repo root (turbo); or, in this package:
pnpm --filter @unframework.dev/integration test -- --project "browser:vue"   # a subset
pnpm test:update          # rewrite the golden outputs and the shared expectations (never in CI)
pnpm test:baselines       # rewrite the Linux screenshot baselines, in Docker
pnpm test:baselines:download   # or copy in the ones CI generated for this branch (or a <run-id>)
pnpm test:baselines:check # compare the browser projects with them, as CI does, in Docker
pnpm test:canaries        # prove that every live layer catches the corruption it exists for
pnpm test:canaries L8     # the canaries of one layer, or name canaries by id
pnpm test:canaries L8 --shard 1/2   # a part of the cases, as CI runs a browser canary (ADR-0052)
pnpm test:canaries L13-console-warn --shard 2/4 --skip-node   # without its node projects, which shard 1 runs (ADR-0188)
pnpm test:canaries L8 --time-limit 570   # stop after 570 s and say which specs had not finished, as CI does (ADR-0187)
```

## A case

```
cases/basics/hello/
├── Hello.uf.tsx                       the input
├── hello.test.ts                      the browser spec, written once and run on every target
├── case.json                          optional: { description, main, ssr: { <scenario>: { props } }, ssrThrows: { props }, axe: [rule ids], requires: why, reference, colorScheme, typeOracle: "tsgo" }
├── __output__/
│   ├── ir.json                        the IR snapshot, validated against @unframework.dev/ir's schema
│   └── <target>/<files>               the golden outputs: formatted, reviewed, checked in place
├── __expected__/                      shared by all seven targets
│   ├── diagnostics.json               the expected diagnostics ([] when there are none)
│   ├── ssr.default.html               the normalised server HTML of each SSR scenario
│   ├── dom.initial.html               the normalised client DOM of `expectParity("initial")`
│   ├── aria.initial.yaml              its accessibility tree
│   ├── trace.after-click.json         the steps that led to `expectParity("after-click")` (L9)
│   └── geometry.initial.json          its geometry and computed styles (Linux)
└── __screenshots__/initial-chromium-linux.png   its pixels (Linux)
```

A diagnostics case (`cases/diagnostics/*`) has no spec: its `__expected__/diagnostics.json` lists
the diagnostics, and `__output__/diagnostics.txt` is the code frame people and agents read.

The browser projects run every case in the light colour scheme. A dark-theme case opts in with
`"colorScheme": "dark"`: the setup file emulates `prefers-color-scheme: dark` before the spec
mounts anything, and the startup check asserts it once it applies, waiting at most 5 s
(ADR-0061, ADR-0081). Both run for every spec file, since files may share a page. A case may also hold `.css` files
beside its inputs; the loader reads them as neither inputs nor specs, and a stylesheet a target
emits is a golden file under `__output__/<target>/` like any other. The toolchain projects leave
emitted `.css` files out of what L3, L4 and L5 check; the compile project parses each with
lightningcss instead (ADR-0063).

### Composables and shared modules

A case may hold `.uf.ts` composables and plain `.ts` modules beside its `.uf.tsx` inputs (ADR-0069,
ADR-0070). It still needs a `.uf.tsx`: the main input is a component.

- A `.uf.ts` is a source like a `.uf.tsx`: the compile project compiles it to every target
  (`compile()` takes one from M5's composables on), its IR snapshot is
  `__output__/ir.<Stem>.json` (`ir.useToggle.json`), and its outputs join `__output__/<target>/`
  (`useToggle.ts`, Svelte's `useToggle.svelte.ts`, Angular's `use-toggle.ts`). A `.uf.ts` and a
  `.uf.tsx` of one stem would share a snapshot, so the loader refuses them.
- A `.ts` module that is not the spec is no compile's input. The compile of each source that
  imports it copies it into `__output__/<target>/` at its own file name (ADR-0070), and L2 fails a
  copy that is not the module byte for byte. Two sources that import one module each copy it:
  `caseOutputs` keeps a path two sources produce once when the contents are the same.
- The toolchain projects hand every emitted file but a sheet to L3, L4 and L5, the `.ts` and
  `.svelte.ts` modules included. On Vue, Svelte and Astro, L3 runs Vite's TypeScript transform
  over a `.ts` module, where no framework compiler reads one, and Svelte's `compileModule` after
  it over a `.svelte.ts`; ESLint reads only the template files and the `.svelte.ts` modules. Vue's
  L3 gives `compileScript` the output tree, so `defineProps<X>()` resolves an `X` imported from a
  `.ts` module or another `.vue` file (ADR-0067).
- `tsconfig.cases.json` type-checks the `.uf.ts` and `.ts` sources with the `.uf.tsx` ones, the
  specs left to `tsconfig.json`.
- Each target's `composable` test compiles the `composables/`, `modules/` and
  `semantics/composable-*` cases for its target and runs its L3 to L5 checks on the outputs,
  through a helper that takes the case ids (`packages/codegen/test/composable-cases.ts`). A listed
  case that is missing fails it.

### A case of several sources

A case may hold several `.uf.tsx` inputs (ADR-0057): a component and its children, or a harness
parent that composes the component under test. `case.json` then names the main one, the one the
spec mounts and the SSR scenarios render: `"main": "Form.uf.tsx"`. A case of one input needs no
`main`.

A case Vue has no output for, because it requires a capability Vue's cell leaves unsupported
(`listbox`), names the target that writes its expectations instead: `"reference": "react"`
(ADR-0057). The compile project checks that Vue declares the capability unsupported and the named
target native; the named target's projects run after Vue's and before every other target's, and
`pnpm test:baselines` takes the case's pixels from it (`semantics/listbox`).

```
cases/components/form/
├── Form.uf.tsx                        the main input ("main": "Form.uf.tsx")
├── Field.uf.tsx                       a child (or a harness parent)
├── form.test.ts
├── case.json
└── __output__/
    ├── ir.json                        the main input's IR snapshot
    ├── ir.Field.json                  each other input's, named by its file
    └── <target>/<files>               every input's outputs, each file named by its component
```

- Every input compiles to every target. Their outputs share `__output__/<target>/`, so two
  components of a case may not have one name on any target, and the compile project fails a
  golden file that no input produces.
- Each input compiles with its case's resolver and a syntactic type oracle over the cases
  directory (`caseResolver` and `caseOracle` in `harness/sources.ts`, ADR-0067), which read the
  case's own files and the packages they import: a props type or a child's API may come from
  another input or a `.ts` module of the case. The browser and SSR projects compile through the
  unplugin, whose resolver and oracle are rooted at Vite's root, this package.
- A case whose `case.json` names `"typeOracle": "tsgo"` compiles with the tsgo adapter instead
  (ADR-0109), for a check only a type-checker makes, like a directive's value (UF6007). Its
  syntactic layer reads the same files, and its checker builds a project of the case's own
  directory. The checker types the source each compile is given, a canary's corrupted one or a
  fix-applied one included. Only `diagnostics/directive-value-type` needs it.
- `__expected__/diagnostics.json` holds every input's diagnostics, each with its `file`, sorted by
  file, then by span; `__output__/diagnostics.txt` frames them by file.
- The golden guard judges each module the browser and SSR projects compile on the files that
  compile produced, so a child is judged against its own files.
- The spec imports the main input only, and a mount listens to the main component's events. A
  test that needs slots, children or a model does not pass them as mount options: it mounts a
  harness parent, written in `.uf.tsx` as an input of the case, which passes the slot content,
  binds the models, listens to the child's events and renders what it holds
  (`<output>{text.value}</output>`). The spec asserts on what the parent renders, and on
  `view.emitted` of the parent's own events. The parent exercises each target's consumer
  output, which a mount option would bypass.
- The browser and SSR projects load a child by the import its parent's output writes
  (`./Field.vue`, ADR-0053). The unplugin resolves that import from the parent's compile, to the
  child's module, and watches the child's file for the parent. Angular's ngtsc step resolves and
  loads each child before it compiles the parent, and Astro's render server asks the browser
  project to resolve and compile it, since the browser imports only the main component.

The `.html` expectations use the canonical format of `@unframework.dev/testing/normalize`: one node
per line, JSON-quoted text and attribute values, and form-control state as `uf:*`
pseudo-attributes. The normaliser removes framework noise, and only the target's own (ADR-0031):
every comment, which frameworks use as anchors; the attributes its framework adds, such as
`_ngcontent-*`, `q:*`, `data-hk` and `data-astro-cid-*`; Angular's `uf-*` host elements with
`display: contents`; Qwik's `q:template` elements, where its server render keeps a slot's
unclaimed fallback (ADR-0058); and Qwik's `<style q:style>` elements, where its server render
writes a component's `useStyles$` sheet, which its client writes in `<head>` (ADR-0063); and
Qwik's empty `<script hidden>` with only its own attributes, where its server render writes the
visible task of a component that renders no element of its own, a teleport root's (ADR-0098). For every target, the reference included, it also writes one form of what
renders alike however it is written:

- attributes sorted by name, and a `class`'s tokens sorted, one space apart;
- a `style` in the CSSOM's format, its declarations sorted by property unless the order of two
  of them decides what renders (ADR-0044);
- no `class` without a token, no `style` without a declaration, and no declaration with an empty
  value (ADR-0044);
- a boolean attribute's value written empty (`disabled="disabled"` is `disabled=""`), and on
  Qwik, whose client writes a boolean that is on as `="true"`, that value too (ADR-0044);
- no markup of a form control's initial state where its live `uf:*` state says the same: an
  `<input>`'s `value` that equals its `uf:value`, its `checked` where `uf:checked` is `"true"`, an
  `<option>`'s `selected` where `uf:selected` is `"true"`, and a `<textarea>`'s text that equals
  its `uf:value`. react-dom and Astro write the initial state as markup where Vue sets the
  property, and the state compares in `uf:*` (ADR-0058);
- the compiler's generated ids renumbered `uf-id-1`, `uf-id-2`… by first appearance wherever they
  appear: every attribute value and text node, and the ARIA tree and payloads with them;
- whitespace collapsed as Chromium renders it, and kept as written where the model cannot tell
  (around a table-internal box in an inline box, for one).

Nothing else is normalised. Markup the HTML parser would repair is an error, not a difference to
smooth over; adjacent text nodes read as one text, as HTML cannot tell them apart (L10's capture
merges them too, ADR-0044). The details are in `packages/testing/README.md` (Normalisation).

### Adding one

1. Create `cases/<area>/<name>/<Name>.uf.tsx` and, unless it is a diagnostics case,
   `<name>.test.ts`. The area, the name and every scenario (of `expectParity` and of
   `case.json`'s `ssr`) are kebab-case (`KEBAB_CASE` in `@unframework.dev/testing/node`): words of
   `a-z` and `0-9` joined by single hyphens, such as `after-click`. A spec:

   ```ts
   import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
   import { expect } from "vitest";

   import Counter from "./Counter.uf.tsx";

   describeTargets("state/counter", () => {
   	it("renders the initial count", async () => {
   		const view = await mountScenario(Counter, "initial"); // case.json's ssr.initial.props
   		await view.expectParity("initial");
   		await expect.element(view.getByRole("status")).toHaveTextContent("2");
   	});

   	it("increments and emits the new value", { requires: ["interactivity"] }, async () => {
   		const view = await mountScenario(Counter, "initial");
   		await view.user.click(view.getByRole("button", { name: "+3" }));
   		await view.expectParity("after-increment");
   		await expect.element(view.getByRole("status")).toHaveTextContent("5");
   		expect(view.emitted("change")).toEqual([[5]]);
   	});
   });
   ```

   Write each spec by these rules (ADR-0043, ADR-0050); the canaries depend on them, and the
   compile project checks the ones a spec's text shows (`specProblems` in `harness/cases.ts`):
   - Each test calls `expectParity` (after its interactions, if it has any), then asserts at
     least one positive fact about what it rendered, through the view's queries (`getByRole`,
     `getByText`, …): text or a role that is there, not only one that is absent. Emits are
     checked with `view.emitted`/`view.events`. A test without an assertion fails L8
     (`requireAssertions`). The L8 canary, which renders nothing, must fail L8 on every spec and
     target, but it judges the (case, target) cell, which fails when any of the case's tests
     does: a test that asserts only absences passes against the empty render unseen beside one
     that fails. This rule, not the canary, keeps such a test out. A test that requires nothing
     asserts first through a locator (`await expect.element(view.getBy…)`, or `expect.poll`):
     against the empty render it then fails as a query that finds nothing, the canary's evidence,
     on Astro too, where no action of another test fails first.
   - An assertion reads the page once: the view settled after its mount and after each step, so
     `expect.element` finds its element and runs its matcher one time, and a `view.user` action
     fails at once on an element that is not there (ADR-0189). A spec that waits on work no adapter
     can settle names its wait, `expect.element(locator, { timeout })` or `expect.poll`.
   - A test asserts after `expectParity`: between a step (a `view.user` action, a
     `view.rerender` or a `view.clock.tick` of a mounted view) and the `expectParity` that
     compares it, it asserts nothing (`expect`, `expect.element`, `expect.poll`), and it ends
     with no step uncompared. Steps in a row may share one `expectParity`, unless a step acts on
     what an earlier step's handler alone renders, or follows a submission or a link that a
     handler must prevent: then the earlier step gets its own `expectParity` first. Either way a
     step whose handler is missing fails L9, which compares its trace, before a later action or
     assertion can abort the test; the L9-unwired-handler canary depends on it, and judges the
     second half. The compile project checks the first (`specProblems`).
   - A test whose expectations depend on client code declares `requires: ["interactivity"]`
     (and any option capability it relies on): an action, an emit, a mounted state that a
     lifecycle hook, a watcher or `watchEffect` changed, or state or consts surviving a
     rerender. On a target whose cell is unsupported (Astro) it is skipped, and the skip is
     recorded on every browser layer and listed in the matrix.
   - At least one test of a case checks a scenario before it acts, and requires nothing, unless
     the case's mount-time client code changes the DOM: then every test requires
     `interactivity`, the server render (L6) checks Astro, and `case.json` says why in its
     `requires` note.
   - A case that a target has no output for (it expects the error that target declares for a
     capability it lacks, a UF4xxx) still loads its spec in that target's browser project,
     against a stand-in for the component (`harness/no-output.ts`), and every one of its tests
     is skipped there, whatever it requires, with `no output: <the expected errors>`: a
     mechanical cause, which the summary excuses on that target alone. Its tests require only
     what they use, so a static test requires nothing and the other targets, Astro included,
     check it.
   - A spec acts only through `view.user` (`click`, `dblClick`, `tripleClick`, `hover`,
     `unhover`, `fill`, `type`, `clear`, `keyboard`, `tab`, `focus`, `selectOptions`, `wheel`):
     never `userEvent`, `page` or a locator's own actions, which skip the adapter, the settling
     and the trace.
   - Timer cases use `view.clock`: a test whose component starts an interval mounts with
     `{ clock: true }`, which fakes `setInterval` and `clearInterval` before the component
     mounts, and moves time only with `view.clock.tick(ms)`, a step of the trace holding what
     the intervals did (`lifecycle/unmount-timers`). A real interval would fire inside a step on
     a loaded machine and after it on another. Any other timer runs in real time: a spec that
     waits for it names its wait, as above, a fixed wait only proves that nothing more happens
     (after an unmount), and no `expectParity`, step or action comes while such a timer that
     changes the DOM or emits can fire: it starts from an action after the first
     `expectParity`, and stops (or the view unmounts) before the next.
   - A DOM read that feeds state or an emit reads what layout does not decide (`textContent`,
     attributes, `value`, `document.activeElement`), never geometry: the expectations are
     written on macOS and compared on Linux.
   - A spec asserts the focus inside a list only where the focused row keeps its place: a browser
     blurs a moved element, and only React puts the focus back (semantics contract, keyed
     lists, ADR-0096). A reorder or a replaced item keeps a row's element and typed text
     everywhere, so a spec asserts those freely, and requires `keyed-identity`.
   - A spec never branches on the target: one expectation, verified seven times.
   - Each test names its own scenario: unique in the case, with a string literal; and each test
     has a name of its own in the case, by which the summary compares the targets' tests.
   - A scenario with a server twin mounts with `mountScenario(Component, name)`, which takes the
     props from `case.json`, so the server and the browser render the same props. A
     browser-only scenario (an explicit `undefined`, which JSON cannot carry, or a `rerender`)
     says so in a comment and mounts with `mount(Component, { props })`, typed by the
     component's props.
   - No hooks: each test mounts what it checks, and the setup's own `afterEach` records L8 and
     L13.
   - A `sourcemaps/*` case wraps the step that throws in `view.expectThrown(() => view.user.click(…))`.
     That step is no step of the trace, so it takes no `expectParity` (ADR-0078). The case holds one
     `throw`, and the harness finds its line in the source. A case whose computed throws reads it in
     one expression with the state it depends on: Qwik doesn't run a reader of only that computed
     again once it throws.

2. Run `pnpm test:update` for the new case alone:

   ```sh
   pnpm test:update -- --project compile --project 'ssr:*' -t '<area>/<name>'
   pnpm test:update -- --project 'browser:*' cases/<area>/<name>
   ```

   The compile project writes `__output__` and `__expected__/diagnostics.json`. The reference
   target (Vue, decision D10) writes the shared expectations, and every other target is compared
   with them in the same run. The `ssr:*` projects write the server HTML, and the `browser:*`
   projects the DOM, ARIA and trace expectations. A change that touches every case, like one to a
   target or the harness, runs `pnpm test:update` with no filter.

3. Push, and once CI's `Baselines` job has run, `pnpm test:baselines:download` copies in the
   Linux screenshots and geometry it generated. `pnpm test:baselines` makes the same files
   locally, in Docker.
4. Review every new file as carefully as code: the expectations are the contract.

## The layers

| Layer | Project                                                          | What it checks                                                                                                                                                                                                                                                                                                           |
| ----- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| L1    | `compile`                                                        | The diagnostics equal `diagnostics.json`: no internal error (UF9xxx), and in a case with a spec no error but one a target declares for a capability it lacks. Every fix applies and recompiles clean, but for what the target's capability cells report.                                                                 |
| L2    | `compile`                                                        | The IR and the outputs equal `__output__`, byte for byte, with no stale files; compiling twice gives the same bytes; formatting is idempotent; every emitted sheet parses.                                                                                                                                               |
| L3    | `toolchain:<target>`                                             | Each output passes its framework's own compiler with zero warnings.                                                                                                                                                                                                                                                      |
| L4    | `toolchain:<target>`                                             | Each output type-checks under one strictness for all seven checkers, one run per target over every case; a tsconfig problem fails every case. The case's consumer fixtures fail exactly where their directives say (below).                                                                                              |
| L5    | `toolchain:<target>`                                             | Each output passes oxlint's shared baseline rules and its framework's lint rules with zero warnings; rules that judge the author's code are off.                                                                                                                                                                         |
| L6    | `ssr:<target>`                                                   | The server render equals `ssr.<scenario>.html`.                                                                                                                                                                                                                                                                          |
| L7    | `browser:<target>`                                               | The client DOM and the ARIA tree equal `dom.<name>.html` and `aria.<name>.yaml`.                                                                                                                                                                                                                                         |
| L8    | `browser:<target>`                                               | The spec's own assertions pass: what it rendered, what a rerender with new props changes, what its actions change and the events it emits.                                                                                                                                                                               |
| L9    | `browser:<target>`                                               | After every action and rerender, the normalised DOM, the ARIA tree and the events emitted equal the steps of `trace.<name>.json`.                                                                                                                                                                                        |
| L10   | `browser:<target>`                                               | Geometry and computed styles first, then pixels, with zero tolerance by default.                                                                                                                                                                                                                                         |
| L11   | `browser:<target>`                                               | axe-core reports no violations, or exactly the case's `axe` list.                                                                                                                                                                                                                                                        |
| L12   | `hydrate:<target>`                                               | Every spec again, each mount the case's server render hydrated: the framework reports no mismatch, the ids are the server's, the DOM is the expected one and the target's own client render, nothing logs, and the spec's steps and assertions pass (ADR-0095).                                                          |
| L13   | `ssr:` and `browser:`                                            | No `console.warn` or `console.error` during render or mount.                                                                                                                                                                                                                                                             |
| L14   | `compile`, and the `sourcemaps/*` cases in `ssr:` and `browser:` | Each output's source map decodes and names its source with that source's content, and each segment without a name maps to the same text in both files. A shared module's copy names itself, and a scoped sheet's map has no segments. A thrown error's top frame in the case maps to the case's `throw` line (ADR-0078). |
| L15   | `bench`                                                          | Each case's compile time, as a ratio of `basics/hello`'s, stays within twice its budget, and each target's bundled output size within its budget plus 5%.                                                                                                                                                                |

**L15's budgets** (ADR-0078). The default run leaves the `bench` project out, since it times 20
compiles of every case, so a run without it fills each L15 cell with `skip(not in this run)`.
`pnpm --filter @unframework.dev/integration budgets` runs it alone, and so do CI's `Bench` job and
`pnpm test:canaries L15`.

`pnpm test:budgets:update` measures every cell and writes `budgets.json`,
which is never edited by hand: a change to an output's size runs it again. For a new case,
`pnpm test:budgets:update -- --missing` measures only the cases with no budget, and
`-- --case <id>`, repeatable, only the cases it names. Both leave every other
entry as it was, and time each case against `basics/hello` as a full run does.
A time is the main thread's CPU time, as a ratio with the `basics/hello` compile run right before
each iteration, so both see the same load and `basics/hello`'s own never fails (ADR-0133).
A size is the target's framework compile (`frameworkEmit` in its toolchain), bundled and minified by
rolldown, with the framework, each `.css` and each `passThrough` import left external. Each output
file is an entry, but for a shared helper module in `_unframework/` (ADR-0121), which only the
files that import it reach, as in an app: inlined where one imports it, a shared chunk where
several do.

**L4's consumer check** (ADR-0059). A case may have consumer fixtures per target, hand-written in
that target's language under `../toolchains/<target>/consumers/<area>/<case>/`: one correct
consumer, which must check clean, and one fixture per misuse of a prop, an event, a model or a
slot, or of a type the component's module exports (ADR-0068). A misuse carries a directive on the
line before it, `// @uf-expect TS2322 Field.prop:label` or `// @uf-expect TS2322
Button.type:ButtonProps` (an HTML comment in markup), and the same checker run as L4 judges it in
the case's L4 cell (`harness/consumers.ts`): every directive must be met by a diagnostic with its
code on the next line, any other diagnostic fails, and a directive's declaration must exist in the
case's IR. A failure names the declaration's line from its IR span: its `.uf.tsx` line, or for a
type re-exported from a case's `.ts` module, its line there (`types.ts:2`). A kind a target cannot
check is declared in `CONSUMER_GAPS`, with its reason, and a directive of that kind fails; so is a
finer part of one, a slot without props (`named-slot`) or a slot whose props name a type parameter
of its component (`generic-slot-props`), which leaves the target's other slots checked.

The `L4-consumer` canary types every output's props, events and slots `any`, and declares every
exported `interface` and type alias, and each name of a type re-export, `any`, so every directive
must go unmet. On Vue it also turns `inheritAttrs` off and binds `v-bind="{ ...$attrs }"` for
`v-bind="$attrs"`, since Vue's checker would still check a declared prop the
root also takes, or a misspelt one, against the root's attributes (ADR-0118).
`../toolchains/README.md` has the layout and the notes per checker.

A browser project runs its spec files one after another on each of its tester pages, which keep
their modules, so the testing setup and the framework load once per page (ADR-0092). The setup file
still runs for every spec file, and resets what a test leaves on the page: the mounted views, the
mouse, the keys, the focus, the clock and the colour scheme. A console message logged after a
file's last test, once its `afterAll` hooks have run, is judged with the next file's first test and
names the case it came after.

A page still keeps what every file it ran loaded, so it retires after `FILES_PER_PAGE` spec files
(12, in `harness/projects.ts`): it closes, and a new page takes the next file (ADR-0165). This
holds a page's memory flat as the corpus grows, in every page project and every run. A fresh
tester frame alone doesn't: Chromium keeps what a closed frame held. The setting reaches Vitest
through the repository's Vitest patch, as `browser.ufFilesPerPage`.

A page that keeps two cases' modules also keeps their Angular components, so two components that
Angular gives one ID warn NG0912 there. Angular's ID hashes a component's selector and compiled
shape, not its template. The Angular page projects' last setup file reports each spec file's
component IDs to the `ufComponentIds` command, which fails the spec file whose component has an ID
another case's component already has, in every run where both run. A canary run leaves the check
out, since its corruption can give two cases' components one ID on purpose (ADR-0142).

A hydrate project (`hydrate:<target>`, L12, ADR-0095) runs every spec again, with each `mount` and
`mountScenario` rendering the case's main component on the server, through the `ufHydrationRender`
browser command, in the SSR environment of the project's own browser server, then hydrating that
HTML with the target's hydrate adapter (`toolchain/hydrate`). It records every check as L12, and
none as L7 to L11, L13 or L14: a failure names its sub-check, `mismatch` (the framework's own
signal, or a hydration it could not finish), `ids` (the raw ids of the server's HTML), `DOM`,
`client agreement` (the target's own client render of the same props, in a second root), `console`,
`trace` or `interactions`.

A hydrate project captures no pixels and writes nothing: it compares with the shared
expectations, Vue's included, so an update run runs it after every project that writes them. A
run of several targets gives each target a process of its own (below), where the hydrate project
runs right after its own browser project (ADR-0162). A single Vitest run of several targets in
Chromium, as CI's jobs and the canaries make, still runs the hydrate projects after every browser
project, because every page project's browser commands go through that run's main process
(ADR-0120). A spec must mount its case's main
component, which the server renders. Qwik resumes instead of hydrating and Astro runs nothing in a
page, so their `hydration` cells are unsupported and their hydrate projects skip every test.

`browser:vue` keeps a fresh frame for each spec file, because Vue's development build stops
running mounted hooks on a page where one threw, and `sourcemaps/mounted-throws` throws on purpose.
`FRESH_PAGE_PER_FILE` in `harness/projects.ts` lists each such target with its reason. In a live
`browser:*` Vitest run, `browser:vue` runs alone before the followers, so it opens two tester
pages per CPU (`referencePages`).

Vitest 5.1 shares one budget of tester pages among the browser projects of a
`sequence.groupOrder` group: the group's `maxWorkers`. So a group of two or more page projects
(`browser:*`, `hydrate:*`) and no node project gets each project's Vitest 5.0 count,
`min(12, cpus − 1)`, times its projects, up to 28 pages in all (`groupPages`, ADR-0129). A canary
run's eight browser projects get 3 pages each on CI's 4 vCPUs, the count they were measured on. A
group with a node project keeps Vitest's default, as does a run outside Chromium, and a
`--maxWorkers` you pass sizes every project.

So `pnpm test:canaries` runs a canary's node projects before its page projects, in a Vitest run of
their own (`canaryRuns`).

`pnpm test` (`scripts/run.ts`) splits a run of several targets into Vitest processes
(`scripts/lanes.ts`, ADR-0160), since one process holding every project made its main process the
limit:

- **The reference job** runs `browser:vue`, then each case reference's browser project on its own
  cases, so every follower has their captures. They go to disk, under the run's `.live/<run>/`,
  where a follower in another process reads them (ADR-0164). An update run puts `compile`, the
  toolchains and those targets' `ssr` projects in it too. With baseline pixels there is none.
- **The node job** runs `compile` and `harness` beside it.
- **Lanes:** once the reference job ends, one process per target runs that target's `toolchain`,
  `ssr`, `browser` and `hydrate` projects, slowest target first. `UF_LANES` sets how many run at
  once: 3 by default in Chromium, 1 in another engine. Each lane opens 2 pages per lane of the
  pool (`--maxWorkers`, ADR-0161), and the reference job the pool's total.

Each process prints its output whole when it ends, after a line with its start, end, exit status
and Vitest's `Tests` line. The summary then requires a matrix of every project the run selected,
so a lane that died fails the run by name. A run of one target's projects, like CI's jobs, is one
process as before.

A local run is scoped by what changed since the merge base of `UF_SCOPE` (`origin/main` by
default) and HEAD (ADR-0167, ADR-0177). The golden guard makes a page test run a case's committed
files, and `compile` proves they are what `compile()` writes, so a change to what `compile()`
writes reaches a lane through a case's files. A page project also runs compiler code that
`compile` never does: `createProject` and its `Project`, the source map helpers `composeJoinedMap`,
`withLineStarts` and `chainMap`, and the helpers of `ir` the testing API imports. A change to a file
that holds one (`LANE_PATHS` in `scripts/scope.ts`) runs every lane on every case, as a toolchain
does (ADR-0178). A file inside a case's folder keeps that case: on one target for a file under its
`__output__/<target>/`, else on every target. The compiler's and the targets' `src`, outside a
toolchain, and each package's `test/` keep nothing of their own. A doc no test reads is ignored,
and any other file runs every lane on every case. A kept lane runs its `toolchain` and `ssr`
projects whole and its `browser` and `hydrate` projects on its cases alone, the reference job runs
the cases of every kept lane, and the node job always runs. The run prints its scope in a
`[uf:scope]` line, and the summary lists each job it left out as `not run: <lane> (<projects>),
<reason>` and each one it narrowed as `run on <n> case(s) only (<cases>): <lane> (<projects>),
every other: <reason>`, in its output and in `parity-matrix.md`. An update run, a run that names its projects
or sets `UF_TARGETS`, and `UF_SCOPE=all` run every lane. CI names the ref itself, on a pull request
alone: each lane (`.github/actions/lane`) runs `scripts/scope.ts --lane <target>` and takes its path
filters, or runs no test, and the merge queue, a push to `main` and a run by hand run every lane on
every case (ADR-0178).

No project caches transformed modules across runs (`fsModuleCache: false`, ADR-0129): the cache's
key leaves out the compiler's sources and `UF_CANARY`, so a run would test modules an earlier run
compiled.

The hydrate projects share their pages on every target, Vue's included: a fresh frame for each
spec file that a `-t` run skips stalled the tests it kept. The harness's sequencer
(`harness/sequencer.ts`) runs `sourcemaps/mounted-throws` after every other spec file of
`hydrate:vue`, so no file runs after it on its page. `LEAVES_PAGE_UNUSABLE` in
`harness/projects.ts` names that one case per target, with its reason (ADR-0106).

The sequencer also runs Svelte's async-runtime spec files after every other file of
`browser:svelte` and `hydrate:svelte`. A component that awaits at its top turns on Svelte's async
runtime for the rest of the page's life, and that runtime runs a later file's effects in another
order. A case joins by its Svelte output, through the toolchain's `awaitsAtTop`, so there's no list
to keep (ADR-0151).

An async setup's loaders resolve after a microtask (`await Promise.resolve()`), deterministically,
so the server and the client load the same values, and a mount has resolved before the first
settle round reads it: settling stops when two rounds read the same DOM, so a slower setup could
read as settled while it is pending (ADR-0101).

Each test records its layers in its task meta: `expectParity` records L7, L9, L10 and L11
without throwing, so the assertions after it always run, and the setup's `afterEach` records L8
from the test's own errors (and L9 for a step no `expectParity` compared), then fails the test
with every failed layer. A test skipped by capability records the skip on every browser layer
before it is skipped; the matrix (version 6) also keeps each test's scenarios and capability
skip by the test's name, which the summary compares and lists. The parity reporter writes
`.reports/parity-matrix.<run>.json`; `pnpm --filter @unframework.dev/integration summary` merges them
into `parity-matrix.json` and `parity-matrix.md` (CI's job summary). `UF_BROWSER=firefox` or
`webkit` runs the browser projects in that engine (ADR-0066): L10 compares each target with the
reference's capture from the same run, nothing is written, and the matrices go to `.reports/<engine>/`, merged
into `parity-matrix.<engine>.json` and `.md`. In those engines each browser project runs alone,
the reference first, then the targets a case names as its reference, then each other target in
order, and each runs one spec file at a time (ADR-0081): parallel tester pages in one engine take
the focus from each other, and five followers at once ran WebKit out of memory. The normalizer gives
the few styles an engine spells its own way Chromium's spelling, for that engine alone.
The nightly workflow runs both engines. WebKit runs in three Vitest runs, each with the
reference, because Vitest kept every project's browser alive until its run ended (they stay until
a nightly measures WebKit with ADR-0135's patch, which closes a finished project's browser), and
`summary -- --browser-only` merges them, expecting only the browser projects and their layers
(ADR-0081). Firefox runs once, then the same summary. A difference there is an issue to fix. Only what
the engine itself can't do becomes a quarantine entry, which names that `browser` (ADR-0191). A cell is `pass`, `fail`,
`skip(reason)` or `quarantined(issue)`; a skip on a live layer names a capability the target
lacks (`requires interactivity: …`) or a mechanical cause (no output, no spec, the live
reference, a component that did not render, no scripted interaction). A follower's L10 is
`skip(reference not run: …)` when the case's reference has a browser project in the run that
didn't finish the case's spec file, as when its browser connection closes and Vitest drops the
rest of its queue. The summary never accepts that skip: it folds the blocked cells, the
reference's missing cells of those cases and their scenario differences into one problem that
names the reference's project and quotes Vitest's error, so the run fails once, with its cause
(ADR-0091). The summary itself fills an
L15 cell with `skip(not in this run)` in a run without the `bench` project. A diagnostics case has no
spec: where its target has output (its only diagnostic is a capability's note, as UF4004), the
compile project records its browser layers `skip(no spec: …)`, and its server render checks the
output. A project that collects no tests fails, and when every
project ran, a missing cell fails. A project ran when an unfiltered run, or every shard of one
(`--shard 1/n` to `n/n`, of the same projects and nothing else filtered), ran it; a file or
test-name filter, or a missing shard, makes a partial run. In CI the summary is the `Parity matrix` step of `Merge gate`,
which requires every lane's matrix and the other projects', but on a scoped pull request, where it requires the projects that
ran and lists the rest as not run (ADR-0178); `pnpm test` summarises the projects it ran, so a run of some
of them (`--project`, `pnpm test:baselines:check`) is a partial run.

## The rules that keep it honest

- **A view's captures cover what it teleported** (ADR-0098). Each element a view's render appends
  to `<body>` outside its container is the view's, claimed by the view or L12's client render
  that reads it first. L7 and L9 write it after the container's children in a `<uf:teleported>`
  marker, the ARIA snapshot after the container's, L10's geometry under `uf:teleported[i]/` and
  its screenshot over the union of the boxes, and L11 runs axe on it. A case pins `to="body"`,
  and marks each element it teleports `data-teleported`, which no server HTML holds.
- **A test leaves nothing in `<body>`** (ADR-0098). Once its views are unmounted, an element the
  test added fails L8, naming it: a component removes what it appends to `<body>`.
- **A capture never samples a transition mid-way** (ADR-0100). The determinism reset gives every
  transition and animation no duration, and each settle also waits until no CSS transition, CSS
  animation or Web Animation in the page runs, for at most 2 seconds: one still running then fails
  the settle, never a retry. A spec that tests a `<Transition>`'s timing gives its case's `-active`
  classes a duration of its own, in a `<style>` it appends to `<head>` inside its own test, with
  `!important`, and removes in a `finally`. It reads the classes once a frame, or with a
  `MutationObserver` attached before the action, since `view.user` returns once the page has
  settled. Each case's sheet declares durations of 100 ms or less, which the reset turns off.
- **Frames run on a clock the harness drives** (ADR-0159). A settle waits two of the clock's
  frames, which it runs at once, not two real 16 ms frames. Between settles, real frames run them. A wheel input, a
  screenshot and a page that holds a `ResizeObserver` or an `IntersectionObserver` still wait real
  frames. The nightly keeps real frames everywhere (`UF_FRAMES=real`), so a difference the clock
  hides fails it.
- **Check mode never writes.** A missing artefact fails with the command that creates it. CI is
  always in check mode, and `pnpm test:update` refuses to run there.
- **One expectation, written once.** In update mode only the reference target writes the shared
  expectations; the others must match what it wrote in the same run (`sequence.groupOrder` runs it
  first).
- **The browser runs the reviewed code.** A guard fails any module whose compiled output differs
  from its committed golden file. A mount listens to the events the main module the project
  compiled declares (the unplugin reports every compile; `ufComponentEvents`), never to a committed IR an
  update run has not written yet. A module that fails to compile fails its own spec's import
  only: the browser projects send Vite's error to no page, whose overlay would cover the page
  every later spec clicks in. Such a spec records no cell, so a case its target cannot compile
  yet gets a stand-in instead (ADR-0068): where the target's quarantine holds an L3 entry for
  the case and its browser build type-checks its output (Angular's, through ngtsc), the spec
  loads the stand-in, its tests run, and the setup records every browser layer as failed with
  the stand-in's cause. The case's quarantine lists those browser cells, and the summary excuses
  the tests' scenarios on that target. Once the L3 entry goes, the spec loads the real output,
  and a browser entry that then passes is stale.
- **Only pixels and geometry are Linux's.** `pnpm test:baselines` runs the reference alone and
  fails when a DOM, ARIA tree, trace or server HTML expectation reads otherwise in the container
  than in the repository: those are written by `pnpm test:update` wherever it runs, and must not
  depend on the platform.
- **Pixels are Linux's.** The committed PNG and geometry come from `pnpm test:baselines`, in the
  same Playwright image the CI browser jobs use, on linux/amd64: the container exports
  `UF_BASELINE_ENVIRONMENT`, and no other environment may write them. The container sees the
  repository read-only. Once it stops, the script takes the baselines that changed out of it
  and copies only regular files at a baseline's path into the repository; anything else there
  refuses the copy. Elsewhere, every target is compared with the Vue capture from the same run (live mode),
  and nothing visual is written.
- **CI generates them too (ADR-0062).** On every pull request, the `Baselines` job runs the same
  update in the same image on a real x64 runner, without Docker, and uploads the baselines that
  changed or are new as the `baselines` artefact. It never commits, and it uploads nothing when
  nothing changed. `pnpm test:baselines:download [<run-id>]` takes the artefact of a run (by
  default the current branch's latest), through the same filter, and copies it into the cases.
- **No stale expectations.** Every file under a case's `__expected__` and `__screenshots__`
  belongs to its diagnostics, an SSR scenario of its `case.json`, or an `expectParity` scenario
  of its spec (named with a string literal, so the harness can read it). The compile project
  fails on any other file, and `pnpm test:update` deletes it.
- **Canaries.** `pnpm test:canaries` corrupts the compile in a way one layer exists to catch,
  mostly with a compiler plugin (an unexpected diagnostic in every source, a throwing plugin, an
  IR change, an edited output file, output that differs between two compiles, unformatted
  output, a mismatched closing tag, a type error, a `debugger` statement, an idiom the
  framework's lint rules forbid, wrong text, a render of nothing, element listeners removed on
  the cases whose specs act, wrong text on the cases whose specs rerender, a hidden root,
  inverted colours, an invalid ARIA role, a console warning, and in the hydrate projects' page alone
  wrong text and element listeners removed, so the server's HTML stays right), with a fix that fixes nothing (corrupted by
  the harness, on the cases whose diagnostics have a fix), with a shifted segment of a compiled source map
  (corrupted by the harness, since the `output` hook runs before a map exists), with the map of
  every module the `ssr` and `browser` projects serve for the `sourcemaps/*` cases moved down a
  line (a Vite plugin after every other), and with one that only the golden
  guard can catch, in the server render and in each browser spec's import. The run fails unless
  every canary is caught by its own layer on every case and target it corrupts, in each
  sub-check it names: the diagnostics (the diagnostics cases' too) and their fixes, the IR
  snapshot and the golden files, determinism and formatting, the baseline lint rules and the
  framework's, the DOM and the ARIA tree, the spec's assertions, the traces, geometry and pixels,
  the server's console and the page's, the source maps' round trip and the thrown errors' mapped stacks. Each kind of project is judged on its own cells (the
  server's console proves nothing of the page's), and only on the tests that ran: a browser
  project proves nothing of a case none of whose tests runs on its target (each skipped by a
  capability it requires), and a canary of the tests that act or rerender is judged only where
  such a test runs. A cell a target skipped by capability ran nothing to corrupt, and is excused
  like a quarantined one; a target on which the canary applies to no case (Astro, for the
  cases whose tests act) is not judged, and the run says so. A canary changes only what every render shows
  and keeps the IR valid; the harness's unit tests run each one on every case of the corpus it
  applies to. CI runs the
  canaries as a matrix, a layer or a canary per step, with at most one canary that runs the
  browser projects in each. A canary whose specs run, in the browser or the hydrate projects,
  waits out a timeout at most of their failures, so it runs in shards (`--shard 1/2`, ADR-0052,
  ADR-0115): each holds a part of the cases, runs its specs in the browser and hydrate projects
  and every other project whole. Its page projects are judged on its cases, and its node projects
  on every case, so one shard of a run is enough for them, and the others pass `--skip-node`
  (ADR-0188). `scripts/canary-matrix.ts` lists the jobs, with the seconds each canary takes. A pull request and the merge queue run a
  sample: one shard of each sharded canary, shard `run_number mod n + 1`, and every other canary
  whole, packed into eight jobs by those seconds, each canary a step of its own (ADR-0192). `nightly.yml` and a run by hand run every shard, one to a job, so a miss in a shard the gate left out can
  stay on `main` until someone reads the next nightly. The canaries that run no page have a job with
  no container, `canaries-node`. Each step passes
  `--time-limit 570`, 30 seconds under its ten minutes (ADR-0185). A script that reaches its limit prints `OUT OF TIME, no
  verdict` with each project and spec that had started and not finished, stops Vitest and fails:
  the canary is not judged, and the job's artifact holds the `vitest.log` written until then
  (ADR-0187). A pull request runs the matrix only when it changes a path that can change a
  canary's answer: `CANARY_PATHS` in `scripts/canary-paths.ts` lists them, Markdown left out, and a
  skipped job counts as passed. A push to `main` runs none of it, `workflow_dispatch` runs all of
  it, or the canaries its `canaries` input names, and `nightly.yml` runs it whole every night, in Chromium (ADR-0073, ADR-0084). A change to
  documentation alone skips the test jobs too, on a pull request, in the merge queue and on a push
  to `main`, unless it changes a doc a test reads (`TESTED_DOCS` in the same script). The `Checks` job still
  builds the docs site for one of its pages. A release-only change, like the Version Packages pull request
  and the push that merges it, skips the canaries, the test jobs and the build (ADR-0134).
- **Qwik's listeners run as they do once each has run, and none is ordered by the harness.** A
  Qwik handler, task or local function runs once its QRL has resolved, and a QRL resolves on its
  first run, through the `import()` of its segment, which the browser answers in a later task,
  even when Qwik's preloader (`@qwik.dev/core/preloader`) has fetched it: the preloader only
  fetches bundles (`<link rel="modulepreload">`). Once resolved, a QRL runs inside the dispatch,
  and the listeners run in the DOM's order. The Qwik browser project checks that state, which
  the contract covers (ADR-0050): before the component renders, and again before each input of
  an action, its adapter loads every segment the component's QRLs reference and resolves the
  QRLs (`@unframework.dev/target-qwik/toolchain`, `loads.ts`). It never orders an import: one it did
  not preload is handed over as the browser answers it. So no browser test sees a listener's
  first run, which the contract declares instead (ADR-0050, the semantics page's "Outside the
  contract"): until its code has loaded, a listener runs after the event's dispatch, so it reads
  the DOM after the event's default action (a Backspace has emptied the field), finds the data
  an event carries only while it is dispatched gone (`clipboardData`, `dataTransfer`), and its
  controls do nothing; and the listeners of one input run in the order their code arrives,
  which the page does not decide. Of these, the controls are reported: a `preventDefault()`,
  `stopPropagation()` or `stopImmediatePropagation()` that the body of a `$` function calls on
  its event while the event is dispatched is logged on the console (L13), since on a first run
  it would come too late; Qwik runs controls at dispatch (`sync$`, `preventdefault:click`).
- **The quarantine only shrinks.** `harness/quarantine/<target>.ts` lists a target's known
  failures, each with a reason and an issue, so each target's work edits its own file
  (ADR-0057); `harness/quarantine.ts` joins them, refuses an entry filed under another target,
  and holds `LIVE_LAYERS` and the entries' validation. A quarantined cell still runs and must
  still fail; once it passes, the entry is stale and fails the run until it is removed. An entry
  with `browser: "firefox"` or `"webkit"` holds in that engine's nightly alone, for what the engine
  can't do (ADR-0191).
- **The coverage gate.** Every kind of the IR's coverage records (render nodes, attributes,
  bindings, setup items, handlers, watch sources and the references of setup code), every
  capability a target supports and every catalogued diagnostic code needs a case
  (`harness/coverage.ts`). `harness/coverage-exemptions.ts` excuses the ones that have none yet,
  each with a reason; an exemption that the corpus covers fails the gate.

## Where things live

- `harness/projects.ts`: the Vitest projects (`compile`, `harness`, `toolchain:`, `ssr:` and
  `browser:` per target, and `bench`, which only `--project bench` runs). `UF_TARGETS=vue,react`
  restricts the targets; a target a case names as its own reference (`"reference"`, ADR-0057) still runs that case alone (`referencesOnly`).
- `harness/cases.ts`: the corpus, each case's inputs (its `.uf.tsx` and `.uf.ts` sources and its
  `.ts` modules), its main one and its `case.json`;
  `sources.ts`: how a case's inputs join their diagnostics and golden files.
- `harness/bench.test.ts`: L15, which reads `budgets.json`. `scripts/budgets.ts`: how it measures,
  and `pnpm test:budgets:update`.
- `harness/compile.test.ts`, `toolchain.test.ts`, `ssr.<k>.test.ts`: the node-side layers, with
  each `ssr.<k>.test.ts` one shard of `ssr.ts` (ADR-0093), which runs the testing package's one
  server render comparison (`describeServerRender`, ADR-0086) with the corpus's skips, and L14's
  deliberate throws;
  `compile-checks.ts`: L1's fix check, L2's determinism and formatting checks, and the scoped
  sheets' parse; `toolchain-results.ts`: what L3, L4 and L5 make of each tool's report, and the
  files they check; `consumers.ts`: L4's
  consumer check and `CONSUMER_GAPS`.
- `harness/engines.ts`: the styling engines every ssr and browser project loads, and Astro's
  render server too (ADR-0064): Styleframe, and `harness/fixture-engine.ts`, an engine of a few
  lines with no dependency, whose `virtual:fixture-engine` modules the `engines/fixture-engine`
  case imports, typed by `fixture-engine.d.ts`.
- `styleframe.config.ts`: the Styleframe configuration of the `styleframe/` and `theming/`
  cases, Community only (ADR-0064). `harness/styleframe.ts` loads Styleframe's plugin with it in
  every ssr and browser project, and gives the checkers `styleframe.d.ts`, the declarations
  Styleframe writes for it (`pnpm test:update` rewrites them). `harness/styleframe.unit.test.ts`
  builds it for production with no licence key (`scripts/styleframe-build.ts`), and a
  configuration flagged as Pro fails the same build.
- `harness/no-output.ts`: the browser projects' stand-ins for the components a target has no
  output for, or cannot compile yet.
- `harness/canaries.ts`, `canary-verdict.ts`, `load-failures.ts`, `running-specs.ts`: the
  canaries, how `pnpm test:canaries` judges each run, the specs a canary run could not load, and
  the specs it has started and not finished, which a canary that runs out of time names (ADR-0187).
  `canary-matrix.unit.test.ts` tests which canary jobs a run of CI starts
  (`scripts/canary-matrix.ts`, ADR-0188).
  `canaries-script.unit.test.ts` runs the script on a real canary, and stops it: by its time limit,
  without `ps`, and by an interrupt.
  `canaries.unit.test.ts` tests each canary on components of its own, and `canaries-corpus.ts`
  on every case of the corpus, in the shard files `canaries-corpus.<k>.unit.test.ts`.
- `harness/shards.ts`: how many shard files the slow node-side checks run as, and how each shard
  takes its share by position, so Vitest runs one project's shards in parallel (ADR-0093): four
  corpus shards, and four ssr shards for Angular, whose renders wait on ngtsc, and one for every
  other target. `shards.unit.test.ts` holds the files on disk to the counts.
- `harness/measure.unit.test.ts`: how `scripts/measure.ts` reads `ps`, `top` and its arguments,
  and sums a sample's footprint, Chromium processes and other CPU, and
  `measure-report`, `measure-tree` and `measure-interrupt.unit.test.ts` the script itself on real
  commands, through `measure-script.ts`.
- `@unframework.dev/testing`: the public API every spec imports from its root (`describeTargets`,
  `it`, `mount`, `mountScenario`, the `View` with `expectParity`, and the matchers), and the
  internal subpaths the harness uses (`/harness`, `/setup`, `/<target>`, `/node` for the write
  policy, the visual capture and the parity reporter, and `/normalize`). A spec imports nothing
  else from the repository: the lint rule in `oxlint.config.ts` refuses any subpath of the
  package, any other `@unframework.dev` package, and a relative path into `harness/`, `scripts/` or `packages/` (ADR-0085). `tests/repo/test/corpus-imports.test.ts` runs oxlint on it.
- `@unframework.dev/target-<name>/toolchain`: each framework's Vite plugins, mount adapter (with its
  rerender), server renderer, compiler check (L3), type check (L4), lint (L5) and production
  compile (L15).
- `../toolchains/<name>`: the checkers and tsconfigs that type-check each target's outputs,
  with TypeScript 7 for React, Solid, Qwik, Svelte and Astro (the last two through content
  mappers, ADR-0173) and TypeScript 6 for Vue and Angular, and the lint configurations:
  `output.oxlintrc.json` for every target (not `.oxlintrc.json`, which the repository's own
  lint would pick up), and `eslint.config.js` for the template languages (Vue, Svelte, Astro,
  Angular). Qwik's type-aware rules run in ESLint from `../toolchains/qwik-eslint`, a lint host
  on TypeScript 6 that `../toolchains/qwik` installs: typescript-eslint cannot load the
  TypeScript 7 its tsgo needs. The harness passes them explicitly, since the outputs it lints
  sit outside the toolchain directories (ADR-0042).
- `scripts/measure.ts`: runs one command in the caller's directory, and writes its wall time, the
  summed RSS peak of its process tree, its exit status and the processes it left behind to
  `.reports/measure/<label>.json`. On macOS it also writes the tree's peak physical footprint
  (`peakFootprintGib`, what Activity Monitor shows) and its most `chrome-headless-shell`
  processes at once (`peakChromiumProcesses`), and everywhere the mean CPU cores the processes
  outside the tree used (`otherCpuCores`), since the machine may be shared (ADR-0135). `--max-rss-gib` (32 by default) sets the ceiling where it stops
  the tree. The report reads `did-not-complete` when the command could not start, or the tool
  stopped it: at the ceiling, on a signal, or when it could not sample.
- `scripts/matrix-diff.ts`: compares two parity matrices cell by cell, or with `--stable` two runs
  of each of two runners, comparing only the cells whose status holds within each runner. Add
  `--case <id>` to read only some cases.
