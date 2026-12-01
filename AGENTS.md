# Unframework

Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik
and Astro components. The source is ordinary TSX with Vue-inspired APIs (`ref`, `computed`,
`defineEmits`, …) imported from `@uxfront/unframework` and erased at build time. The output has no runtime:
each file depends only on its framework, on the helper modules its tree generates in
`_unframework/` (ADR-0121), and on any module a styling engine's Vite plugin registers, which passes
through as written. Every output is verified by executed tests, from golden
files and each framework's own compiler to server HTML, the DOM, the accessibility tree and pixels
in a real browser.

Read the [UXFront vision](https://raw.githubusercontent.com/uxfront-com/.github/main/VISION.md)
before you plan, build or write docs here. It says how Unframework, Open Components, Styleframe
and Inkline fit together, and why all compiler work belongs here, never in a library that uses it.

## Where the project is

- **M0, the walking skeleton, is done:** the whole pipeline and the verification machine, around
  static elements, text and attributes.
- **M1, props and static JSX, is done:** typed signature props with static defaults, expressions,
  conditionals, keyed lists, fragments, bound attributes, `class` and `style` in their literal
  forms, spreads with known keys and SVG, documented on unframework.dev (`apps/web/content/docs`).
  L5 (lint) and L8 (behaviour) are live.
- **M2, reactivity, events and behaviour, is done:** the setup as a scope-analysed subset in source
  order (`ref`, `computed`, `watch`, `watchEffect`, `onMounted`, `onUnmounted`, `nextTick`, local
  constants, functions and `let`s), element listeners with Vue's names and the capture, once and
  passive options, `defineEmits`, template refs, `useId`, and version 1 of the semantics contract
  with the differences it declares (`apps/web/content/docs/3.reference/3.semantics.md`). L8 drives
  interactions through `view.user`, and L9 (interaction traces) is live. Astro is declared static:
  its interactive tests are skipped by capability, visibly in the parity matrix.
- **M3, composition, is done:** child components imported from `.uf.tsx` files, whose APIs reach
  `compile()` through a resolver (`createFileResolver`, a subset of M5's project graph), slots
  (named, scoped, with fallback, presence and forwarding), `defineModel` and `v-model` on
  components and form controls, `class` and `style` fallthrough, `defineExpose` and component
  refs, `provide` and `inject` with injection keys, and `<component is>` over known sets. Layer 2
  of the checks (§5.6) rejects an unknown prop, event, model or slot and a literal outside its
  union, with a did-you-mean, and L4 checks hand-written consumer fixtures on every typed target.
  A case may hold several sources.
- **M4, styling and visual parity, is done:** a sibling stylesheet (`import "./Button.css"`),
  scoped by the compiler with Vue's attribute algorithm (`data-uf-<id>`), with `:deep()`,
  `:slotted()`, `:global()`, the child-root rule, layers, media queries, keyframes and custom
  properties, emitted as `<source>.css` and attached each target's own way. Any styling engine
  works through the virtual modules its Vite plugin registers (the `passThrough` option,
  `virtual:` by default), tested with Styleframe Community, which needs no licence key, and with a
  fixture engine. Tokens and theming, with a per-case colour scheme, and the binding forms M1
  deferred are in too: a `style` bound to a value, run-time class collections, a spread's
  `style`, vendor prefixes and a static table-internal `display`. Angular and Qwik cascade sheets
  in render order (`sheet-order`, UF4002, info), and Angular renders a host between a parent and a child's root (UF4003, info).
  L10 also compares the `::before` and `::after` styles, and CI's `Baselines` job generates the
  Linux screenshots and geometry. Firefox and WebKit run nightly (`nightly.yml`), live against
  Vue in the same engine: a report that gates no pull request, red until each engine's
  differences are fixed or declared, so read its matrix rather than its status. Documented on
  unframework.dev (`2.components/17.styles.md`, `18.styling-engines.md`).
- **M5, cross-file types, consumer typing and composables, is done:** a props type may come from a
  `.ts` module, a child's module or a package, read through the type oracle
  (`@unframework.dev/type-oracle`, syntactic by default, or `@unframework.dev/type-oracle-tsgo` on
  TypeScript's checker), with `extends` chains, intersections and the five utility types. A
  component may be generic (`function List<T>`), and Angular types its generic scoped slots by the
  constraint (UF4004, info). Each output exports every type its module exports. Components read
  shared `.ts` modules, copied into each output tree unchanged, and their module's own top-level
  `const`s. A `.uf.ts` composable compiles to one module per target in that target's idiom, and
  React and Solid declare its effect order (UF4005, info). The project graph (`createProject`)
  recompiles only what an edit reaches, and reports an import cycle of components (UF1205). Probes
  pin layer 1 of the consumer checks, stock tsgo. Layer 3, the content mapper, is left out:
  TypeScript 7.1 refuses `.uf.tsx` as its extension (ADR-0072). Documented on unframework.dev
  (`2.components/19.types-and-generics.md`, `20.composables.md`, `21.shared-modules.md`).
- **M6, build integration and distribution, is done:** `@unframework.dev/unplugin` runs on unplugin's
  generic hooks, with an entry for every bundler unplugin offers, and only Vite is tested
  (ADR-0075). On Vite it detects the target from the framework's plugin (UF7005, UF7006), serves
  each module's source map, routes edits through the framework's own hot updates, compiles the
  `.uf.tsx` sources a package ships (`./source/*`) and refuses a file outside `server.fs.allow`.
  `@unframework.dev/unplugin/astro` is the Astro integration. `unframework.config.ts`, written with
  `defineConfig` from `@uxfront/unframework/config`, loads under type stripping (UF7001 to UF7004). The CLI,
  `@unframework.dev/cli` behind the umbrella's `unframework` bin, runs `build` (with `--package`, one
  package with each target in its framework's format, ADR-0077), `check` (pretty, JSON or SARIF),
  `explain` and `init`, and `create-unframework` starts a project (ADR-0076). A host app checks
  its `.uf.tsx` files through `tsconfig.uf.json` (ADR-0080). A host file that imports one still
  fails the host's own `tsc`. Outputs carry source maps anchored after emit and remapped through
  oxfmt (ADR-0074), so a thrown error resolves to its `.uf.tsx` line on every target. L14 (source
  maps) and L15 (budgets) are live (ADR-0078). `tests/e2e` installs packed tarballs of a sample
  design system in seven apps, six of them in plugin mode too, with Playwright smoke and HMR specs
  (ADR-0079). Documented on unframework.dev (`4.tooling/`).
- **M7, public testing and visual tooling, is done:** a design system tests its components the way
  the corpus tests the compiler. The root entry of `@unframework.dev/testing` is its public API
  (`describeTargets`, `it`, `mount`, `mountScenario`, …), with two matchers,
  `toHaveNoAxeViolations` and `toHaveAriaTree`, and the case (one test file, its `.uf.tsx`, an
  optional `case.json` and the generated `__expected__/`) is the public test unit. The harness's
  machinery lives under `./harness`, and a lint rule holds the corpus and the sample design
  system's tests and examples to the root entry (ADR-0085). `defineTestConfig`
  (`@unframework.dev/testing/config`) builds a project's browser and SSR projects from its
  `unframework.config.ts`, and a project compares pixels live by default, in CI too (ADR-0086).
  `@unframework.dev/visual` renders each `*.example.uf.tsx` on every target, compares them with
  L10 and writes `report.json` and `report.html`. An example that declares props is UF7011
  (ADR-0087). `unframework preview` shows every example and component on every target side by
  side, with a Vite server for each (ADR-0088). `test`, `visual` and `preview` come from the
  umbrella's `unframework` bin, which takes both packages as optional peer dependencies, since
  `cli` sits below them in `LAYERS`. CI's `Design system` job runs the sample design system's
  tests and visual suite from packed tarballs on all seven targets (ADR-0089). Both packages
  are public from the first release, and property-based fuzzing is left for later. Documented on unframework.dev (`4.tooling/5.testing.md`, `6.visual.md`,
  `7.preview.md`).
- **M8, advanced features and versioned targets, is done:** L12 (hydration) is live. A
  `hydrate:<target>` project puts each case's server render in a page and hydrates it, on React,
  Vue, Svelte, Solid, Solid 2 and Angular (ADR-0095, ADR-0106). Qwik resumes a server render instead
  of hydrating it, so its `hydration` cell is unsupported (UF4001, info) and its resumption isn't
  checked yet. Astro is static. M8's review of D7 moved Qwik to its 2.0 release candidate, still
  experimental (ADR-0094). A keyed item keeps its element and typed text while its list reorders,
  and its focus where it keeps its place (`keyed-identity`, ADR-0096). `innerHTML` sets an element's
  markup, with a warning (UF3051, ADR-0097). `<Teleport to>` mounts content elsewhere on the page,
  like a dialog (ADR-0098). `defineDirective` declares a portable directive that `v-name={value}`
  applies, and the tsgo oracle checks its value (ADR-0099, ADR-0109). `<Transition>` runs Vue's
  enter and leave classes as a condition shows or hides an element (ADR-0100). An `async` component
  awaits its data at the top of its setup, and an `await` after other setup items is UF2039. A
  parent's Vue output wraps it in `<Suspense>`, as a hand-written Vue parent must, and a Svelte app
  sets `experimental.async` (ADR-0101). Astro renders once on the server, so its `keyed-identity`,
  `teleport`, `directive` and `transition` cells are unsupported (UF4001, info). `solid@2` is an
  eighth built-in target, on Solid 2.0.0, and opt-in: the default targets stay the seven (ADR-0102).
  The eighth framework drill took 2 hours 29 minutes from the fork to the corpus green on eight
  targets. Vue 3.6's Vapor mode is deferred until Vue 3.6 is npm's `latest`. The corpus holds 378
  cases. Documented on unframework.dev (`2.components/22.raw-html.md` to `26.async-setup.md`, and
  the Keyed lists and Hydration sections of `3.reference/3.semantics.md`). **M9, agent tooling, is
  next** (plan §9).
- Anything outside the built subset is rejected as UF1002 (`unsupported-syntax`) until its
  milestone lands. The authoring types already accept the whole language (plan §4).
- The plan describes the target state. The code is the truth for what is built:
  - IR kinds: `packages/ir/src/types.ts`
  - capabilities: `packages/codegen/src/target.ts`
  - live layers: `LIVE_LAYERS` in `tests/integration/harness/quarantine.ts`
  - diagnostic codes: `packages/diagnostics/src/catalogue.ts`

## Read first

| Document                            | Read it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/plan.md`                      | For the architecture. Cited everywhere as §n, principles P1–P8, goals G1–G7, layers L1–L15, milestones M0–M10, decisions C1–C4 and D1–D13, risks R1–R14.                                                                                                                                                                                                                                                                                                                                                                       |
| `docs/adrs/README.md` and the index | Before you reopen a decision. ADR-0018 to ADR-0033 record what the M0 spikes and build settled, ADR-0034 to ADR-0044 what M1 settled, ADR-0045 to ADR-0052 what M2 settled, ADR-0053 to ADR-0060 what M3 settled, ADR-0061 to ADR-0066 what M4 settled, ADR-0067 to ADR-0071 what M5 settled, ADR-0074 to ADR-0080 what M6 settled, ADR-0085 to ADR-0089 what M7 settled, ADR-0094 to ADR-0102, ADR-0106, ADR-0108 and ADR-0109 what M8 settled. An accepted ADR is newer than the plan: where the two differ, follow the ADR. |
| `tests/integration/README.md`       | Before you touch the corpus or the harness.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `packages/<name>/README.md`         | Before you change a package. Each README states the package's contract and its toolchain. Keep the README true when you change the contract.                                                                                                                                                                                                                                                                                                                                                                                   |
| `.github/CONTRIBUTING.md`           | For scripts, the package template and releases.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `apps/web/README.md`, The changelog | Before you write a changelog entry for a release.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Layout

```
packages/        ir, diagnostics           pure data and the UF catalogue (no dependencies)
                 parser                    P1: oxc (TS-ESTree) and lightningcss; no TypeScript API
                 type-oracle, -tsgo        props types across files: syntactic, or TypeScript's checker
                 codegen                   the target kit: defineTarget, capabilities, JS/JSX/markup
                                           printers, oxfmt, the Toolchain contract (/toolchain-node)
                 analyzer                  P2 analyse (scopes through @typescript-eslint/scope-manager)
                                           and P3 lower the props, the setup and the returned JSX
                                           into IR
                 target-<name> ×7          emit() and capabilities; /toolchain{,/client,/server} for tests
                 compiler                  compile(): the passes in order, for each selected target
                 unplugin                  the bundler plugin: an entry per bundler unplugin offers
                                           (Vite tested), and the Astro integration (/astro)
                 cli                       the unframework command: build (--package), check,
                                           explain, init
                 create-unframework        create-unframework <dir>: a new project, through init
                 testing                   describeTargets, it, mount, view.user, expectParity,
                                           the axe and ARIA matchers, defineTestConfig (/config),
                                           the harness's machinery (/harness); public API in
                                           ADR-0085; first release is the owner's
                 visual                    examples on every target: unframework visual, its
                                           report (report.json, report.html), unframework preview
                 unframework               the authoring stubs and the JSX types (vendored from
                                           @vue/runtime-dom), with type probes
tests/integration  the corpus (cases/<area>/<name>/) and its harness (harness/, scripts/)
tests/toolchains   one per target: the checker, tsconfig and lint configs for its golden outputs
tests/e2e          seven apps on packed tarballs of a sample design system (design-system/),
                   installed outside the repository and driven by Playwright
tests/repo         repo invariants: package layering, the package template, the diagnostics page
apps/web           unframework.dev: a Nuxt homepage and Docus docs (content/docs)
docs/              plan.md and adrs/
```

`compile()` runs these passes: parse, analyse and lower into IR, the `ir` plugin hook, the
capability check for each target, each target's `emit`, the `output` plugin hook, then oxfmt. It is
a pure function of its input. `packages/compiler-v1` is the gitignored v1 compiler, kept as a
reference only. Never import it, and never add it to the workspace.

## Commands

Use Node 24 or later. `packageManager` pins pnpm. Workspace packages export `src`, so tests and type
checks need no build first.

```sh
pnpm install                          # also installs the Chromium that the browser tests use
pnpm format:check && pnpm lint && pnpm check-types && pnpm test:full   # the full verify loop, before a PR
pnpm format                           # oxfmt; pnpm lint:fix for oxlint's fixes

# Narrower loops while you work
pnpm test:quick                       # the changed packages' tests, the repo invariants and the compile project
pnpm test:quick --base <ref>          # changed since the merge base of <ref> and HEAD, not origin/main
pnpm --filter @unframework.dev/analyzer test                          # one package's own tests
pnpm --filter @unframework.dev/integration test -- --project compile  # L1 and L2 only: the fastest corpus check
pnpm --filter @unframework.dev/integration test -- --project "toolchain:angular"   # L3, L4 and L5, one target
pnpm --filter @unframework.dev/integration test -- --project "ssr:svelte"          # L6, one target
pnpm --filter @unframework.dev/integration test -- --project "browser:vue"         # L7 to L11, and L13
UF_TARGETS=vue,react pnpm --filter @unframework.dev/integration test  # some targets only
UF_BROWSER=firefox pnpm --filter @unframework.dev/integration test -- --project 'browser:*'   # the nightly's run, in firefox or webkit
pnpm --filter @unframework.dev/integration budgets                   # L15: compile time and output size against budgets.json
pnpm --filter @unframework.dev/e2e prepare-apps                       # pack the packages, install the seven e2e apps outside the repo
pnpm --filter @unframework.dev/e2e e2e                                # their Playwright smoke and HMR specs; -- --project 'vue:*' for one app
pnpm --filter web build                                           # the docs: prerenders every page, fails on a broken link

# Commands that write artefacts (never in CI)
pnpm test:update                      # golden outputs and shared expectations; needs vue among the targets
pnpm test:baselines                   # the Linux screenshots and geometry, in Docker
pnpm test:baselines:download          # or the ones CI's Baselines job generated for this branch
pnpm test:baselines:check             # compare with them as CI does, in Docker
pnpm test:canaries                    # after a harness change: every live layer must catch its corruption
pnpm test:budgets:update              # remeasure and rewrite tests/integration/budgets.json

# Generated files
pnpm --filter @unframework.dev/ir generate         # the IR's JSON Schema, after a change to the IR types
pnpm --filter @uxfront/unframework vendor:jsx           # re-vendor the JSX types after a bump of @vue/runtime-dom
pnpm --filter @uxfront/unframework probes               # the JSX type probes (they also run in its tests)

pnpm new:package <dir> "<description>"         # a new package; then add it to LAYERS (see below)
```

Use `pnpm test:quick` while you work, and `pnpm test:full` before you open a pull request.
`test:quick` runs the unit tests of the packages changed since the merge base of `origin/main` and
HEAD, the repo invariants and the corpus's `compile` project, so fetch `origin/main` first. It runs
no `browser:*`, `ssr:*` or `toolchain:*` project and no e2e app: those are for before a PR, through
`test:full`, which runs what CI's test jobs run (`pnpm test:full --list` names each step and the
jobs it leaves out). A change to `turbo.json` or `tsconfig.base.json` counts every package as
changed, so `test:quick` then runs every unit suite.

A run that names a project, applies a filter or sets `UF_TARGETS` is a partial run. Its summary
judges only what ran. `UF_TARGETS` still runs a case on the target the case names as its own
reference (ADR-0057). CI's parity job requires every (case, target, layer) cell. The matrix is in
`tests/integration/.reports/parity-matrix.md`.

## Rules

### Done means green on seven targets

- A compiler change is done when the corpus is green at every live layer on all seven targets (P1).
  Emitted code alone is not done.
- If you intend to change the output, run `pnpm test:update`. Then review every changed file under
  `tests/integration/cases` as you would review code. The expectations are the contract.
- In update mode, only Vue, the reference target (D10), writes the shared expectations, but for a
  case that names its own reference in `case.json` because Vue's cell for a capability it needs is
  unsupported (`semantics/listbox`, ADR-0057). Every other target must match them in the same run. A
  change to Vue's rendering changes the expectations of all seven targets.
- A feature is done when it also has its docs page (plan §9), in `apps/web/content/docs`. Every
  example there is copied verbatim from a corpus case's source and its reviewed golden outputs, so
  when `pnpm test:update` changes an output a page quotes, update the page too. Put
  `<!-- prettier-ignore -->` before each copied block: oxfmt formats a fenced block's code, which
  would change its whitespace.

### Never hand-edit generated files

Generate each of these with its command. The formatter and the linter skip them on purpose.

| Files                                                       | Command                                                                                       |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `cases/**/__output__/`, `__expected__/`                     | `pnpm test:update`                                                                            |
| `cases/**/__screenshots__/`, `__expected__/geometry.*.json` | `pnpm test:baselines:download` (CI's artefact) or `pnpm test:baselines` (Docker, linux/amd64) |
| `packages/ir/schema/`                                       | `pnpm --filter @unframework.dev/ir generate`                                                  |
| `packages/unframework/src/vendor/`                          | `pnpm --filter @uxfront/unframework vendor:jsx`                                               |
| `tests/integration/budgets.json`                            | `pnpm test:budgets:update`                                                                    |
| `tests/e2e/design-system/test/**/__expected__/`             | `pnpm -C tests/e2e/design-system exec unframework test --update`                              |

### Never weaken a check

- When a parity cell fails, fix the cause in the compiler or the target.
- Do not loosen normalisation. It removes only a framework's own noise (ADR-0031).
- Do not add pixel tolerance without a reason for that case.
- Do not delete an assertion. Do not add `.skip`, `.only` or retries.
- A known failure goes in its target's `harness/quarantine/<target>.ts`, with a reason and an issue.
  A quarantined cell still runs and must still fail. An entry that starts to pass fails the run, so
  the list only shrinks.
- `harness/coverage-exemptions.ts` follows the same rule. Every IR kind, capability and diagnostic
  code needs a case, or an exemption with a reason.

### Loud, never silent (P2)

- Passes return diagnostics and never throw. `compile()` throws only for invalid options. A plugin
  or a target that throws becomes a diagnostic.
- Every construct that the compiler cannot lower is a diagnostic with a stable `UF` code from the
  catalogue. Nothing is copied into an output without analysis.
- A check that cannot start fails. Every skip names its reason: a capability or a quarantine entry.
- A flaky parity test is a bug in the compiler or in the harness. Never retry it.

### Deterministic (P8)

- The same input and the same versions give byte-identical output. Never put time, randomness,
  environment data, absolute paths or file-system order into output.
- The dependencies that shape output (oxc, oxfmt, and `@typescript-eslint/scope-manager`, which
  shapes the IR) are pinned exactly in the catalog.
- oxfmt formats code only: TS, TSX and JS files, Vue's and Svelte's script blocks and Astro's
  frontmatter (ADR-0041). Markup keeps the printer's whitespace-safe layout, because whitespace in
  a template changes the DOM (ADR-0026).

### Layering and TypeScript

- A package never imports a package on its own layer or above it. The order is `LAYERS` in
  `tests/repo/test/layering.test.ts`:
  1. ir, diagnostics
  2. parser
  3. codegen
  4. analyzer
  5. the targets
  6. compiler
  7. unplugin
  8. testing
  9. unframework, the umbrella, at the top

  Planned packages (type-oracle, cli, visual, …) already have their slots.

- A target's main entry imports only `@unframework.dev/ir` and `@unframework.dev/codegen`. Its `toolchain/`
  entries are for tests and tooling. Targets never import each other. Toolchain code that two
  targets share goes in `@unframework.dev/codegen/toolchain-node`.
- The repo runs TypeScript 7 (tsgo). Only `type-oracle-tsgo` (from M5) and the test toolchains may
  load TypeScript's API. TypeScript 6 (`@typescript/typescript6`) lives only in
  `tests/toolchains/{vue,svelte,astro,angular}` and in `tests/toolchains/qwik-eslint`, the lint
  host that runs Qwik's type-aware rules (ADR-0045). The Angular compiler stack loads from
  `tests/toolchains/angular` and is never a package dependency.
- Two exceptions sit outside the workspace. The Angular e2e app (`tests/e2e/apps/angular`) declares
  TypeScript 6 with `@angular/cli` and `@angular/compiler-cli`, as an Angular CLI app must
  (ADR-0079). The sample design system's copy declares it with Angular's compiler stack, as the
  testing docs tell a project to (ADR-0089). Each is installed only into its working copy outside
  the repository, so TypeScript 6 still reaches no workspace package.

### Targets and the IR

- **Targets own their idioms (P6).** Logic for one framework lives in its `target-*` package.
  `ir`, `analyzer` and `codegen` stay target-agnostic.
- **Idiomatic output (G2).** Each output must read as a senior developer of that framework would
  write it. It must pass that framework's compiler, type-checker and lint rules with zero warnings.
- **Differences are declared (P4, ADR-0033).** Each target declares a cell for every capability:
  `native`, `emulated` (with the name of its helper) or `unsupported` (with a UF4xxx
  diagnostic). Never let a difference show up only in a test.
- **No runtime (P7, D11).** An output imports only its framework. If a framework lacks a primitive,
  emit a small helper and declare it `emulated`. A helper lives once per output tree, in a
  generated module in `_unframework/` that each output imports by a relative path, unless it can't
  be shared, and then it is printed inline (ADR-0121). The one exception is a module a Vite
  plugin registers, whatever the engine: an import under a `passThrough` prefix (`virtual:` by
  default) reaches every output as written, and that plugin resolves it (§4.4, ADR-0004,
  ADR-0064). Its module may import the engine's own runtime, such as `@styleframe/runtime`. A
  type import is erased, so an output imports the types the source imports by name, a package's
  included (ADR-0067).
- **The IR is plain JSON (P5).** Every node carries a span. Add a field only when a consumer reads
  it. Keep `checkInvariants` true (ADR-0032).

### The source language is fixed by the plan

- Each concept has one canonical form (P3, ADR-0007). Do not add an alternative syntax.
- JSX uses HTML attribute names and Vue event names (`class`, `for`, `onKeydown`).
- A change to the language, to a target's mapping (plan §6), to the harness's rules or to the
  layering needs an ADR.

### Versions

- Every version comes from the `catalog:` in `pnpm-workspace.yaml`, which holds plan Appendix C.
- The installed packages are newer than most training data: TypeScript 7, Vite 8, Vitest 5,
  Angular 22, Qwik 2 RC, Astro 7, oxc 0.152. Read their types and docs in `node_modules` before
  you use an API.

## Recipes

**Add a corpus case.**

1. Create `tests/integration/cases/<area>/<name>/<Name>.uf.tsx`. A case may hold several sources,
   such as a child and its parent: `case.json` then names the main one, `"main": "Form.uf.tsx"`,
   and a test that needs slots or models mounts a harness parent written in `.uf.tsx` (ADR-0057).
2. Add `<name>.test.ts`, unless the case is in `diagnostics/`. Optionally add `case.json` for SSR
   scenarios and the expected axe rules.
3. Write the area, the name and every scenario in kebab-case. Name each scenario of `expectParity`
   with a string literal.
4. Run `pnpm test:update`.
5. Run `pnpm test:baselines:download` after CI's `Baselines` job, or `pnpm test:baselines`, for
   the screenshots and the geometry.
6. Review every new file.

**Change what a target emits.**

1. Edit `packages/target-<t>/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/<t>/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.

**Add a diagnostic.**

1. Add an entry to `catalogue.ts` in its band (UF1 syntax, UF2 setup, UF3 JSX, UF4 portability,
   UF5 styles, UF6 types, UF7 config, UF8 plugins, UF9 internal). Give it a unique kebab-case
   `name`, a severity, a one-line title and a Markdown description that says how to fix the
   problem.
2. Never reuse or renumber a code.
3. Report it at the exact span.
4. If a mechanical rewrite exists, attach a fix with a confidence of `safe` or `likely`. The tests
   apply every fix and compile the result again.
5. Add a `cases/diagnostics/<name>` case that triggers it, or an `EXEMPT_CODES` entry with a reason.
6. Add its section to `apps/web/content/docs/3.reference/2.diagnostics.md`, under its band, with
   the catalogue entry's text and the anchor `[UFxxxx]{#UFxxxx}`: `docsUrl()` links
   `/diagnostics/UFxxxx`, which redirects there. `tests/repo` fails a section that differs from
   its entry.

**Add an IR node or attribute kind.**

1. Change `types.ts`, the builders, `walk` and the invariants in `packages/ir`.
2. Run `pnpm --filter @unframework.dev/ir generate`.
3. Map the kind to a capability in `packages/codegen/src/capabilities.ts`. The records there fail
   type-checking until you do.

**Add a capability.**

1. Add it to `CapabilityName` and `CAPABILITY_NAMES`.
2. Give it a cell in each of the seven targets.
3. Cover it with a case, or with an `EXEMPT_CAPABILITIES` entry.

**Add a package.**

1. Run `pnpm new:package`, then `pnpm install`.
2. Add the package to `LAYERS`.

`tests/repo` fails a package that drifts from the template (plan §5.2):

- `exports` point at `src`, and `publishConfig.exports` point at `dist`.
- tsdown builds the package with `unbundle`.
- `isolatedDeclarations` is on.
- The Vitest tests are in `test/`.

**Record a decision.**

1. Take the next free number in `docs/adrs/`.
2. Fill in `template.md`.
3. Add a row to the index.
4. Run `pnpm exec oxfmt docs/adrs`.

Never rewrite an accepted ADR. Supersede it with a new ADR, or amend it with one.

## Target notes

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

| Target  | Watch for                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React   | The body re-runs on every render, but the source's setup runs once (R1): a setup `const` that reads the component is a `useState` snapshot, client code reads and writes written state through mirror refs, deferred code reads props through mirrors synced in `useLayoutEffect`, a function passed as a value is `useState(() => fn)`, and watchers are effects running effect events, the post ones and `watchEffect` gated until what pre watchers wrote has rendered. React prop names (`className`, `onKeyDown`). Where its synthetic events differ from the DOM's, it listens natively (`event-semantics`, emulated by `listen`); `once` and `nextTick` are emulated too (`useOnce`, `useNextTick`), and `class-binding` (`cx`). Branches that can render one tag at their top are keyed. Where React Compiler cannot compile the output, the component opts out with `"use no memo"`. Composition: slots are props (`children`, `title`, `render<Slot>` for a scoped one, `renderDefault` for a scoped default slot); a model is `value` and `onValueChange`, with local state while `value === undefined`, and a checkbox's or a radio's `v-model` is controlled `checked` with `onChange`, so a listener of the control's `input` reads the model the click wrote (outside the contract: a native cell takes no note, so ADR-0060 and the targets page declare this `onChange` write and the `input` order, with react-dom's stale `checked`), and a bound `<textarea>`'s ref callback puts the caret after its text on mount, unless its native listeners read a list row or a narrowed value (ADR-0060); modifiers and number inputs go through the `useModelText` hook, which writes a `lazy` field as it loses focus; every component with an element or component root takes `className`, `style` and the rest of what its consumer passes, typed as the root element's props but the declared ones (`type <Name>Attributes = Omit<ComponentPropsWithRef<"button">, "title" \| "children">`), or through a root component as that component's props but the ones it sets (`ComponentPropsWithRef<typeof Base>`), which keep the props, models and events it passes on to that component's declarations, a consumer's listener of one it listens to itself called after its own (ADR-0130): the class and style merge into the root (`cx`, the consumer's style spread last), and the root spreads the rest after its own attributes, so the consumer's win, the styled parents' scope attributes with them (ADR-0118). A `<component is>` over tags as the root takes `className`, `style` and what every tag takes, spread on whichever tag renders and typed as every tag's props with the listeners of `DOMAttributes<HTMLAnchorElement \| HTMLButtonElement>`, and a consumer's ref through `mergeRefs` (ADR-0119, ADR-0122). A consumer's listener of a prop the root listens to runs after the root's own, which takes React's event type of that prop, and one whose React prop would not keep the DOM's semantics on that element is UF1002. A root that spreads no rest (a conditional, a `<component is>`, or the root beside a `...rest` element) picks the scope attributes out of the props (`child-root-scope`, emulated by `scopeAttributes`), and the rest's element spreads `restAttributes`; expose is `useImperativeHandle` on a `ref` prop, and a ref on a component that exposes nothing is React 19's `ref` prop on the root element, joined with the root's own ref through an inline `mergeRefs`; keys are contexts declared by their module's main component and read with `use`, and a provided ref is a `refObject` made again each render, so deferred code reads the last render's value. Styles: the output imports its sheet, `import "./Card.uf.tsx.css"`, after its other imports. A `style` bound to a value, or a spread's `style`, goes through `styleObject` (`style-binding`, emulated), `cx` reads an array's entries where a class part may be a collection, and a vendor-prefixed key is `WebkitX`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Vue     | The reference target: its output writes every shared expectation, but those of a case that names its own (ADR-0057). The setup is copied as written, with `watchEffect` as `watchPostEffect` and template refs keyed by their binding's name. State not known to be a primitive is a `shallowRef`, watched through a getter. It renders single-selection list boxes differently, so `listbox` is unsupported. Every optional prop without a default gets `= undefined`, or Vue casts an absent boolean to `false` (ADR-0034). Composition: a recursive component names itself with `defineOptions({ name })` and writes its own tag, and a child named like a Vue built-in (`BaseTransition`, `Component`, `KeepAlive`, `Suspense`, `Teleport`, `Transition`, `TransitionGroup`) is imported, written and named as `<X>Component`. `defineSlots` types each slot's return `unknown`, fallthrough is Vue's own `$attrs`, the props' rest is `v-bind="$attrs"` on its element (`restAttrs($attrs)` there and `scopeAttrs($attrs)` on the root where it is not the root, its attributes typed behind `/* @vue-ignore */`), a ref on a child that exposes nothing is a `computed` of the child instance's `$el`, or `toRef(() => …)` where the child's root is a `<component is>`, whose `$el` changes with its tag (ADR-0122), L4 sets vue-tsc's `fallthroughAttributes` so a consumer's `id` or `@click` type-checks under `strictTemplates` (ADR-0118), a range input's `v-model` takes `.number`, a bound `<textarea>` takes a local directive, `vTextCaret`, that puts its caret after its text once mounted (ADR-0095), and an injection key is a `Symbol` in a `<script lang="ts">` block beside `<script setup>`. Styles: `<style src="./Card.uf.tsx.css">`, without `scoped`, which plugin-vue loads through the unplugin. A `style` bound to a value is `:style` and a class collection `:class`, both Vue's own, and a vendor-prefixed key keeps its kebab case.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Svelte  | Runes mode is forced (`<svelte:options runes>`). State not known to be a primitive is `$state.raw`, the setup's reads of props and state go through `untrack`, watchers are `$effect.pre` with their own previous value, and `onUnmounted` is `onMount`'s teardown, never `onDestroy`, printed after the watchers it must follow. `once` goes through a shared guard (`event-once`, emulated), every id derived from `$props.id()` has a suffix, and template refs are `T \| null` `let`s. Svelte drops whitespace and unmatched selectors, so the printer and the compiler-owned CSS scoping handle them. Never `class:` directives: they remove a token a dynamic class adds (ADR-0038). Composition: slots are snippet props (`{@render}`), and a slot whose name a source binding takes is read as `<slot>Snippet`; models are `$bindable` with Svelte's bindings, and number or modified fields go through `modelText`, with an input's first value read once into attributes it spreads, `{...xField}`, for the server, out of the template's render effect, which would write it back once hydrated, and a textarea's read in the template, since the server writes a spread `value` as an attribute a textarea doesn't show (ADR-0095). `class` and `style` are props merged into the root, through `mergeStyle` where the root has a style of its own. The other attributes and listeners a component does not declare are its props' rest, typed from `svelte/elements` but for its own names and spread last on the root, so the consumer's win, the styled parents' scope attributes with them, and a listener of the root's own calls the consumer's after its own code (ADR-0118). A component that passes names on to its root component's declarations types the rest as `ComponentProps<typeof Base>`, and declares a model it passes on as a `$bindable` of that component's default, bound on it (ADR-0130). A root that spreads no rest picks the scope attributes out of `$props()` (`child-root-scope`, emulated by `scopeAttributes`, with `restAttributes` on a `...rest` element), which a parent passes in an object spread, `{...{ "data-uf-<id>": "" }}`, since svelte-check rejects a prop the child does not declare. A child that exposes nothing takes a `$bindable` `ref` prop its root binds, and a parent binds it with `bind:ref`. A key is `Symbol("…") as symbol & { readonly __value: T }` in `<script module>`, read with `getContext<(typeof Key)["__value"]>`, and a provided ref is a `refObject`. A recursive component imports its own file, which Svelte's L5 configuration alone allows. A `<component is>` whose condition reads a block's variable is an `{#if}` chain. Styles: the instance script imports the sheet, never Svelte's own `<style>`, which drops the selectors it cannot match, and sibling children's sheets are imported sorted, so they load in Vue's order. A `style` bound to a value goes through `styleText`, and a class collection is Svelte's own `class`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Solid   | Solid 1.9, selected as `solid` or `solid@1`; Solid 2 is a target of its own, `solid@2` (the next row). The props are a proxy (`mergeProps`), so never destructure them: every read is `props.x`. A list is the shared `KeyedFor`, whose rows follow the source's `key` (`keyed-identity`, emulated, ADR-0096), and a row is an object of getters, `item.value` and `item.index`, which TypeScript narrows as a prop. Client code has no `batch`: watchers coalesce a run's writes through the inline `createWatcher`, a scheduler as Vue's (`interactivity`, emulated), and Solid renders each write as it is made; narrowed branches take accessor callbacks, not `keyed`, and a read a condition narrows takes `!`; template refs are `T \| null` `let`s the ref callback empties on cleanup. Composition: slots are props (`children`, named props and render functions), resolved with `children()` where tested or with fallback, per row inside a list; a model is `value` and `onValueChange` over a local signal while unbound; `splitProps` takes the declared props, events, slots and models out, with a name passed on to a root component's declaration that the root sets itself, read with a key test (ADR-0130), and the root spreads the others after its own attributes, so the consumer's win, the styled parents' scope attributes with them, and Solid compiles it through `spread`, while `class` and `style` merge into the root from `props` (ADR-0118). A root that spreads no rest picks the scope attributes out of `props` (`child-root-scope`, emulated by `scopeAttributes`, with `restAttributes` on a `...rest` element), and a ref on a child that exposes nothing holds the root element, which the spread hands it beside the root's own `ref` callback; a `<select>`'s options take `selected`, through `selectOptions` where a component, a slot or an interpolation renders them, and a `<textarea>` holds its text on the server, since Solid's server writes `value` as an attribute, and takes a `textCaret` ref that puts its caret after its text (ADR-0095); expose is `props.ref?.(api)` in `untrack`; context is `createContext` with the provider around the template, a ref provided as a `value` getter; `<component is>` is `<Dynamic>`. Styles: the output imports its sheet after its other imports. A `style` bound to a value goes through `styleProperties`, which writes kebab-case keys, `cx` reads an array's entries where a class part may be a collection, and a vendor-prefixed key is `-webkit-x`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Solid 2 | `solid@2` (ADR-0102), a fork of the Solid target in `target-solid2`, opt-in, with Solid 2 installed only in `tests/toolchains/solid2`, from which every solid2 layer resolves it. As Solid but for what Solid 2 changed: a read sees a write only once Solid flushes, so state is the shared `createState`, whose read returns the last write, inline where watchers need their flush requested, a derived value is a function, and the watchers' scheduler is queued at the write and calls `flush()` between pre and post watchers; hooks run from `onSettled`, with a block body; defaults are `merge` getters, since `merge` takes `undefined` for a value; contexts default to `null` and are their own providers; an async setup is an async `createMemo` under `<Loading>`, hydrated with the server's values; `class` takes an array, a boolean ARIA or enumerated attribute goes through `enumeratedValue`, listeners with options are added from the `ref`, and a `ref` that creates a computation is a factory in a `ref` array, since Solid 2 refuses one inside the callback. What falls through splits with `omit`, which also leaves the scope attributes out of a props' rest spread on another element, by rule, and a ref on a child that exposes nothing goes through `clearedRef`, since the child's spread hands it the element from a `ref` callback, where Solid 2 refuses `onCleanup`. Watch the hydration keys: a primitive the client creates and the server doesn't (`createReaction`) shifts them, so it lives in a detached root.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Angular | Inputs are set after construction: a default takes a transform so that `undefined` applies it, and state, a setup `const` or a `let` that reads an input is read once in `ngOnInit`; watchers are effects created there, and a read a condition narrows takes `!`. Listener options are attribute directives (emulated); an element's several listeners of one event are one template listener that chains their statements, a `once` one behind a guard; a handler method returns nothing, since Angular prevents the default on `false`. Outputs keep the source's event names with the tuple payload rule (ADR-0047), except a name a DOM event has, which takes the `uf` prefix (`ufChange`, ADR-0056); a setup binding named like an output, the `class` and `style` inputs or a slot's query is renamed, and a prop, model, event or exposed function named like a slot's query, a lifecycle hook, the fallthrough inputs or another public name is UF2003. `nextTick` renders with `ApplicationRef.tick()` in a microtask, and teardown runs in `ngOnDestroy`, before the outputs stop. The host element wraps the root (`display: contents`, ADR-0010). There is no attribute spread, so spreads are written out per key. Its template parser bounds the expression subset (ADR-0035). TypeScript 6 checks the output. Virtual modules go through our ngtsc step (ADR-0027). Children are `uf-<kebab>` selectors in `imports`, every prop bound so the host keeps no attribute; a child named like the component, two children of one name, and two slots whose directives share an attribute filled in one template are UF1104. The default slot without props is `<ng-content>`, unless the component may render it more than once at a time (`repeated`, ADR-0126); every other slot, a scoped default one and a `repeated` one included, is an `ng-template` directive whose context guard types the consumer's `let-` variables (an empty context without props), rendered through `ngTemplateOutlet`; default-slot presence is unsupported. Models are `model()` and `[(x)]`, aliased to the model's name where the binding has another; a native `v-model` binds `[value]` or `[checked]`, a select's options `[defaultSelected]` and then `[selected]`, so a hydrated option stays selected, a bound `<textarea>` takes the `TextCaret` directive, and its write runs first in the element's one listener of its event; a capture listener keeps its directive and runs first at its target, as on Vue. `class` and `style` fall through as inputs merged into the root, and the host clears both. The other attributes and native listeners come as the `ufAttributes` and `ufListeners` inputs, which the `Fallthrough` directive (`[ufFallthrough]`), shared in `_unframework/`, sets on the root, or on the props' rest's element, through `Renderer2`, the consumer's winning, and where that element binds an attribute of the same name itself, it binds the consumer's value from the record (`fallthrough`, emulated, ADR-0118). A parent binds both on the host, a root component passes them on, and a hand-written consumer's `id="x"` stays on the host. A prop, model or event passed on to a root component's declarations is an input, a model or an output of the component's own, typed `ReturnType<Base["tone"]>`, and bound on the root component. One it sets itself, or its root holds (`ApiMember.held`), is boxed, `{ value }`, so a consumer's `undefined` wins, and one it only passes on crosses in the root's reserved `ufPassed` record, never as `[tone]` (ADR-0130). A component that exposes nothing declares `ufElement`, its root element, which a parent's ref reads through a `computed` (`expose`, emulated). A context key is an `InjectionToken`, read once the inputs are set. `<component is>` is an `@switch`, each `@case` over tags with only the attributes its tag takes (ADR-0119). Inline content beside a host reads with a space in Chrome's accessible name (ADR-0056). Styles: a styled component's `styleUrl` names its scoped sheet, with `ViewEncapsulation.None`, which `ngtscVirtual` reads through the unplugin's `getSheet`; each root node binds the `[ufScope]` directive to the host, which moves the styled parents' `data-uf-*` attributes off the host onto it, though selectors still see the host between a parent and the root, so `child-root-scope` is unsupported (UF4003, info); sheets load in render order, so `sheet-order` is unsupported (UF4002, info). A `style` bound to a value is `[style]`, through `styleObject` where an object spread merges it, and a class part that may be a collection goes through `classNames` (`class-binding`, emulated), since `[class]` reads no nested array. |
| Qwik    | Experimental and pinned exactly (2.0 release candidate, ADR-0094). Respect the QRL `$` capture rules and `track` in tasks: local functions that client code calls are `$()` QRLs, awaited where the call is a statement or its value is used, written in place where a later listener or a task must not wait, and held in `useConstant` when handed to `addEventListener`; statements are ordered so no `$` scope captures a later declaration. A control at the top of a listener becomes a `preventdefault:` attribute (a `sync$` handler on a component's listener), one under a test of the event a `sync$` handler before the `$` one, and any other is `conditional-event-control` (an error). Hooks, post effects and `watchEffect` are `useVisibleTask$`, `onUnmounted` last. The adapter preloads every QRL, so a listener's first run is declared, not tested (ADR-0050). L3 runs the real optimizer, which lowers destructured defaults to `??`. Composition: the default slot is `<Slot />`, which Qwik projects once, so a default slot that is `repeated` or `inFill` is the render prop `default$`, which a parent fills `default$={() => …}`, and a `<component is>` over components that take the default fill differently is one tag per candidate (ADR-0128); other slots are QRL render props (`title$`), a slot named like a Qwik City loader read as `<slot>Slot$`. A model is a prop and `on<Model>Change$`, read through a `useComputed$` and written through a `$()` setter; form controls read their model through a local in render, so Qwik sets the property, and a `v-model` and a listener of its event share one prop, the model's handler first. Every component with one root takes `class`, `style` and its props' rest, typed `Omit<PropsOf<"button">, …>` (`PropsOf<typeof Base>` through a root component that isn't generic, which keeps the names passed on to its declarations, ADR-0130) and spread last on the root, so the consumer's attribute wins, the styled parents' scope attributes with it, and a consumer's listener of an event the root listens to runs after its own, `onClick$={[$(…), onClick$]}`, outside the root's capture or passive group (ADR-0118). A root `<component is>` over tags takes `class`, `style` and what every tag takes, spread on each branch, and a parent types the parameters of the listeners it passes one, which each tag types for itself (ADR-0119, ADR-0122). Expose fills a `ref` signal through `exposeRef`, and a ref on a component that exposes nothing is Qwik's own element ref, passed on in the rest or filled beside the root's own, and a root component that carries the own ref takes one signal, `ref ?? own`, since Qwik serialises a component's props, with a visible task that fills the own one. A conditional or a `<component is>` that a sibling follows sits in its own fragment, because Qwik's diff moves the siblings of a node it replaces, and a `<component is>` with listeners of its own is one tag per candidate, each with only the attributes its tag takes. Styles: `useStyles$(styles)` attaches the sheet imported with `?inline`, and a root that spreads no rest picks its styled parents' scope attributes out of its props (`child-root-scope`, emulated by `scopeAttributes`, with `restAttributes` on a `...rest` element); sheets load in render order, so `sheet-order` is unsupported (UF4002, info). A `style` bound to a value is Qwik's own `style`, through `styleObject` where an object spread merges it, a class collection is Qwik's own `class`, and a vendor-prefixed key is `WebkitX`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Astro   | Static, with no client runtime: state is a constant of its initial value, and listeners, refs, effects, hooks and emits are dropped with what only they reach. `interactivity` is unsupported (info), so interactive tests are skipped by capability. `useId` counts on `Astro.locals`. SSR runs through the Container API. Composition is static: a child is a default import of its own `.astro` file (`Astro.self` when it renders itself), a scoped slot is a render prop named as the slot, or `<slot>Slot` where that name is a reserved word or one of the child's props (`defaultSlot`), and a component that forwards slots renders its child once per set of slots present, since Astro hoists every slot its content names. Every element or component root takes `class`, `style` and the rest of `Astro.props` unless `inheritAttrs` is off: `Props` extends the element's `HTMLAttributes` from `astro/types`, every declared name is destructured, and the root spreads the rest, `{...attrs}`, the styled parents' scope attributes with it (ADR-0118). Astro writes every attribute it is given and the browser keeps the first, so the root takes each of its own only where the consumer passes no key (`"type" in Astro.props ? type : "button"`), so the consumer's `undefined` removes it, a bare boolean attribute Astro doesn't know passes on as `""`, and a listener that falls through is dropped (UF4001, info). A root that spreads no rest picks the scope attributes out of `Astro.props` (`child-root-scope`, emulated by `scopeAttributes`, with `withoutScope` on a `...rest` element); a source type named `Props` becomes `OwnProps`. The scoped sheet is a frontmatter import, which the Container API leaves out, so the browser render command puts each imported sheet before the markup (ADR-0063). Models are props that render their initial state, a key is its value's type, and `inject` gives its fallback. A `style` bound to a value is Astro's own `style`, through `styleObject` where an object spread merges it, and a class collection goes to `class:list`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

## Code and prose

- **TypeScript and ESM, run directly by Node 24's type stripping.** `erasableSyntaxOnly` rules out
  enums, namespaces and parameter properties. Import local files with their `.ts` extension. Use
  `import type` for types (`verbatimModuleSyntax`). `isolatedDeclarations` needs explicit types on
  exports.
- **Tests.** Vitest 5 runs each package's `test/`. Files named `*.browser.test.ts` run in Chromium.
  The harness's own unit tests are `harness/*.unit.test.ts`.
- **Comments say why, not what.** Cite the plan (§, P, L, D) and the ADRs. Match the comment
  density of the code around you.
- **Prose** in docs, comments and messages is plain, with short declarative sentences and British
  spelling (analyse, normalise, behaviour, artefact). Code identifiers keep their established
  American names (`analyzer`, `normalize`).
- **Commits and PR titles** follow Conventional Commits, scoped where one area changes, as in
  `feat(web): …` or `fix(analyzer): …`. PRs follow `.github/PULL_REQUEST_TEMPLATE.md`. A change
  to a published package needs `pnpm changeset`. A new package starts private at `0.0.0`.

  <!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
