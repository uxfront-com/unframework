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
                 target-<name> ×8          emit() and capabilities; /toolchain{,/client,/server} for tests
                 compiler                  compile(): the passes in order, for each selected target
                 unplugin                  the bundler plugin: an entry per bundler unplugin offers
                                           (Vite tested), and the Astro integration (/astro)
                 cli                       the unframework command: build (--package), check,
                                           explain, init
                 create-unframework        create-unframework <dir>: a new project, through init
                 testing                   describeTargets, it, mount, view.user, expectParity,
                                           the axe and ARIA matchers, defineTestConfig (/config),
                                           the harness's machinery (/harness); public API in
                                           ADR-0085
                 visual                    examples on every target: unframework visual, its
                                           report (report.json, report.html), unframework preview
                 unframework               the authoring stubs and the JSX types (vendored from
                                           @vue/runtime-dom), with type probes
tests/integration  the corpus (cases/<area>/<name>/) and its harness (harness/, scripts/)
tests/toolchains   one per target: the checker, tsconfig and lint configs for its golden outputs
tests/e2e          eight apps on packed tarballs of a sample design system (design-system/),
                   installed outside the repository and driven by Playwright
tests/repo         repo invariants: package layering, the package template, the diagnostics index
                   and each code's page
apps/web           unframework.dev: a Nuxt homepage and Docus docs (content/docs), with a page for
                   each diagnostic code
docs/              plan.md, status.md and adrs/
```

Each `packages/<dir>` is the public `@unframework.dev/<dir>`, but for `unframework`, which is
`@uxfront/unframework` (the umbrella, with the `unframework` bin), and `create-unframework`. The
private ones are those under `tests/`, like `@unframework.dev/integration`, `e2e` and `repo-tests`,
`web` and the root, `unframework-monorepo`. Builds write each package's `dist/` and the site's
`apps/web/dist`. `@unframework.dev/repo-tests#test` never caches.

`packages/compiler-v1` is the
gitignored v1 compiler, kept as a reference only. Never import it, and never add it to the
workspace.

## Commands

Use Node 24 or later. `packageManager` pins pnpm. Workspace packages export `src`, so tests and type
checks need no build first.

```sh
pnpm install   # also installs the Chromium the browser tests use, and runs nuxt prepare in apps/web
pnpm format:check && pnpm lint && pnpm check-types && pnpm build && pnpm --filter web check:seo && pnpm test:full   # the gate
```

CI runs on every pull request, whatever its base, and the gate runs all of it that your machine can.
Locally, the gate's corpus step is scoped by what changed since `origin/main`: a lane runs when a
file of one of its cases changed, its browser tests on those cases alone, and the summary lists what
did not run. A change to the compiler's source that moves no case's file runs no lane, but for the few files a
page project runs outside `compile()`, which run every lane.
`UF_SCOPE=all` runs every lane on every case, and `UF_SCOPE=<ref>` compares with another ref. CI
scopes a pull request's lane jobs the same way, and its `Parity matrix` then judges what ran. The
merge queue runs every lane on every case, so `main` is proven on every cell (ADR-0167, ADR-0177,
ADR-0178).
These stay with CI: `Baselines` (Docker: `pnpm test:baselines:check` runs it, and on macOS the browser
projects compare the targets live), `Parity matrix` (it merges CI's artifacts, and the corpus step's
own summary judges a local run), `Changes` and `Merge gate` (they read other jobs), Lighthouse
(nightly, and on a pull request only when `lighthouse.yml` changes) and the Workers Builds preview.
The canaries stay with CI too: it runs them on a pull request only when it changes the harness
(`HARNESS_PATHS`), and in the merge queue for a change on `CANARY_PATHS`
(`tests/integration/scripts/canary-paths.ts`). Both run one shard of each sharded canary, and the
nightly runs every shard (ADR-0188). After a harness change, `pnpm test:canaries L5 L8` runs the
layers you choose. `pnpm test:full --list` names each step and the jobs it leaves out.

```sh
pnpm format   # oxfmt; pnpm lint:fix for oxlint's fixes
pnpm test:quick   # format, lint and types for what changed, its tests, the repo invariants and the compile project
pnpm test:quick --base <ref>   # changed since the merge base of <ref> and HEAD, not origin/main
pnpm --filter @unframework.dev/analyzer test   # one package's own tests
pnpm --filter @unframework.dev/integration test -- --project compile   # L1 and L2 only: the fastest corpus check
pnpm new:package <dir> "<description>"   # a new package; then add it to LAYERS
```

Use `pnpm test:quick` while you work. It compares with the merge base of `origin/main` and HEAD,
so fetch `origin/main` first. It runs oxfmt and oxlint on the files changed since then, the type
checks of the packages changed and of those that depend on them, then the unit tests of the
changed packages, the repo invariants and the corpus's `compile` project. Each step runs whatever
the earlier ones returned, and `pnpm test:quick --list` prints them. It runs no `browser:*`,
`ssr:*` or `toolchain:*` project and no e2e app: those are for the gate. A change to `turbo.json`
or `tsconfig.base.json` counts every package as changed, so `test:quick` then runs every type check
and every unit suite.

Only errors fail `pnpm lint`, never warnings. Never start `pnpm dev`, `pnpm --filter web dev` or `pnpm --filter web preview` in a
script or a check: they don't exit.

## Rules

### Done means green on seven targets

- A compiler change is done when the corpus is green at every live layer on all seven targets (P1).
  Emitted code alone is not done.
- If you intend to change the output, run `pnpm test:update`. Then review every changed file under
  `tests/integration/cases` as you would review code. The expectations are the contract.
- In update mode, only Vue, the reference target (D10), writes the shared expectations, but for a
  case that names its own reference in `case.json` since Vue's cell for a capability it needs is
  unsupported (`semantics/listbox`, ADR-0057). Every other target must match them in the same run. A
  change to Vue's rendering changes the expectations of all seven targets.
- A feature is done when it also has its docs page (plan §9), in `apps/web/content/docs`, whose
  examples copy the corpus verbatim (`apps/web/AGENTS.md`).

### Never hand-edit generated files

Generate each of these with its command. The formatter and the linter skip them on purpose. The
corpus's and the e2e apps' own are in their `AGENTS.md`.

| Files                                                       | Command                                                                                           |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `cases/**/__output__/`, `__expected__/`                     | `pnpm test:update`                                                                                |
| `cases/**/__screenshots__/`, `__expected__/geometry.*.json` | `pnpm test:baselines:download` (CI's artifact) or `pnpm test:baselines` (Docker, linux/amd64)     |
| `packages/ir/schema/`                                       | `pnpm --filter @unframework.dev/ir generate`                                                      |
| `packages/unframework/src/vendor/`                          | `pnpm --filter @uxfront/unframework vendor:jsx`                                                   |
| `tests/integration/budgets.json`                            | `pnpm test:budgets:update`, `-- --missing` for new cases only, or `-- --case <id>` for named ones |

### Never weaken a check

- When a parity cell fails, fix the cause in the compiler or the target.
- Do not loosen normalization. It removes only a framework's own noise (ADR-0031).
- Do not add pixel tolerance without a reason for that case.
- Do not delete an assertion. Do not add `.skip`, `.only` or retries.
- A known failure is quarantined with a reason and an issue, and the quarantine and the coverage
  exemptions only shrink (`tests/integration/AGENTS.md`).

### Loud, never silent (P2)

- Passes return diagnostics and never throw. `compile()` throws only for invalid options. A plugin
  or a target that throws becomes a diagnostic.
- Every construct that the compiler cannot lower is a diagnostic with a stable `UF` code from the
  catalog. Nothing is copied into an output without analysis.
- A check that cannot start fails. Every skip names its reason: a capability or a quarantine entry.
- A flaky parity test is a bug in the compiler or in the harness. Never retry it.

### Deterministic (P8)

- The same input and the same versions give byte-identical output. Never put time, randomness,
  environment data, absolute paths or file-system order into output.
- The dependencies that shape output (oxc, oxfmt, and `@typescript-eslint/scope-manager`, which
  shapes the IR) are pinned exactly in the catalog.
- oxfmt formats code only (`packages/codegen/AGENTS.md`).

### Layering and TypeScript

- A package never imports a package on its own layer or above it. The order is `LAYERS` in
  `tests/repo/test/layering.test.ts`, lowest first, with the umbrella at the top. Planned packages
  (`language-tools`, `mcp`) already have their slots.
- A target's main entry imports only `@unframework.dev/ir` and `@unframework.dev/codegen`. Its `toolchain/`
  entries are for tests and tooling. Targets never import each other. Toolchain code that two
  targets share goes in `@unframework.dev/codegen/toolchain-node`.
- The repo type-checks itself with `tsrs --fast`, the Rust port of TypeScript 7, and oxlint's
  type-aware rules run on its `tsrs-lint` (ADR-0190). The tsgo oracle and the test toolchains stay
  on TypeScript 7 itself (tsgo), and only they may load TypeScript's API. The Svelte and Astro
  checkers run on it too, as `@typescript/native` 7.1.2 with `@sveltejs/ts-content-mapper` and
  `@astrojs/ts-content-mapper` (ADR-0173), so there
  TypeScript 6 is for lint and for the `*-agrees` tests, which run `svelte-check` and
  `astro check`. TypeScript 6 (`@typescript/typescript6`) lives only in
  `tests/toolchains/{vue,svelte,astro,angular}` and in `tests/toolchains/qwik-eslint`, the lint
  host that runs Qwik's type-aware rules (ADR-0045). The Angular compiler stack loads from
  `tests/toolchains/angular` and is never a package dependency. Vue's outputs type-check on
  TypeScript 7, through `@vue/content-mapper` (ADR-0174): TypeScript 6 stays beside it for lint and
  for the `vue-tsc` that has to agree with it. A missing `@angular/compiler-cli`
  or `@typescript/typescript6` elsewhere means the wrong module imports it. The e2e apps have two
  exceptions (`tests/e2e/AGENTS.md`).

### Targets and the IR

- **Targets own their idioms (P6).** Logic for one framework lives in its `target-*` package, whose
  `AGENTS.md` says what to watch for. `ir`, `analyzer` and `codegen` stay target-agnostic.
- **Idiomatic output (G2).** Each output must read as a senior developer of that framework would
  write it. It must pass that framework's compiler, type-checker and lint rules with zero warnings.
- **Differences are declared (P4, ADR-0033).** Each target declares a cell for every capability:
  `native`, `emulated` (with the name of its helper) or `unsupported` (with a UF4xxx
  diagnostic). Never let a difference show up only in a test.
- **No runtime (P7, D11).** An output imports only its framework. If a framework lacks a primitive,
  emit a small helper and declare it `emulated` (`packages/codegen/AGENTS.md`). The one exception
  is Astro's context helper, which imports Node's `AsyncLocalStorage` (ADR-0143).
- **The IR is plain JSON (P5).** Every node carries a span. Add a field only when a consumer reads
  it. Keep `checkInvariants` true (ADR-0032).

### The source language is fixed by the plan

- Each concept has one canonical form (P3, ADR-0007). Do not add an alternative syntax.
- JSX uses HTML attribute names and Vue event names (`class`, `for`, `onKeydown`).
- A change to the language, to a target's mapping (plan §6), to the harness's rules or to the
  layering needs an ADR.

### Versions

- Every version comes from the `catalog:` in `pnpm-workspace.yaml`, which holds plan Appendix C.
  `minimumReleaseAgeExclude` lives there too.
- The installed packages are newer than most training data: TypeScript 7, Vite 8, Vitest 5,
  Angular 22, Qwik 2 RC, Astro 7, oxc 0.160. Read their types and docs in `node_modules` before
  you use an API.

## Things that change together

Some files are contracts, so a change to one carries what depends on it, or merges in order with the
change it would collide with:

- **The IR:** `packages/ir/src/types.ts`, the builders, `walk`, the invariants and
  `packages/ir/schema/`. An IR change lands before the analyzer and target changes that use it.
- **A capability:** `CapabilityName` and `CAPABILITY_NAMES` in `packages/codegen/src/target.ts`,
  and `packages/codegen/src/capabilities.ts`. A new one needs a cell in every target and in
  `apps/web/content/docs/3.reference/1.targets.md`, and two changes that each add one merge in order.
- **A diagnostic:** `packages/diagnostics/src/catalogue.ts`, its row in
  `apps/web/content/docs/3.reference/2.diagnostics.md` and the code's page,
  `apps/web/content/docs/3.reference/2.diagnostics/<code>.md`. Codes go in order and are never
  reused, so two changes that add codes merge in order.
- **Shared expectations** under `cases/**/__expected__/`: Vue writes them for every target (or a
  case's `reference` target in `case.json`, ADR-0057), so a change to Vue's rendering goes first,
  and two changes never regenerate the same cases at once.
- **A package or a version:** `LAYERS`, the `catalog:` in `pnpm-workspace.yaml`, `turbo.json` and
  `pnpm-lock.yaml`. Two changes that each add a package or bump a version merge in order. A new
  package is `pnpm new:package`, `pnpm install` and its `LAYERS` slot in one change, and `tests/repo`
  fails one that drifts from the template (`.github/CONTRIBUTING.md`, "Adding a package").
- **An ADR:** `docs/adrs/` and its index. Two changes never take one number.
- **A docs example** changes with the output it quotes.
- Merge in order two changes to `harness/coverage-exemptions.ts` (or name the entries each owns), to
  one `harness/quarantine/<target>.ts` or `packages/target-<name>/src`, to
  `packages/analyzer/src/expressions.ts`, to `docs/status.md` or to `.github/workflows/ci.yml`
  (the harness's canary tests read it).

## Releases

A merge to `main` deploys unframework.dev through Cloudflare Workers Builds (`apps/web/README.md`).
Packages release from `.github/workflows/changesets.yml`: a merge with a changeset opens or updates
the "Version Packages" pull request, and merging that one publishes (`.changeset/README.md`).

Every release gives `@uxfront/unframework` at least a minor, so its version names the release. When a
pending changeset bumps a public package, `pnpm version-packages`, which the workflow runs, adds a
changeset for it (`scripts/umbrella-changeset.ts`), so don't write one for that reason alone. At 0.x
a major elsewhere still gives it a minor, and from 1.0.0 on, a major. Only a changeset that gives
`@uxfront/unframework` itself a major takes it to 1.0.0. Never run `pnpm version-packages` on a
branch you push.

A change to a published package needs `pnpm changeset`, and a new package starts private at `0.0.0`.
Never rename `changesets.yml`, which npm's trusted publishing is bound to. Once a release of
`@uxfront/unframework` is out, its changelog entry follows in a pull request of its own
(`.github/CONTRIBUTING.md`, "Releases").

## Commits and pull requests

- **Commits and PR titles** follow Conventional Commits, scoped by the package or app directory
  where one area changes, as in `feat(web): …` or `fix(target-solid): …`, and unscoped across areas.
- PRs follow `.github/PULL_REQUEST_TEMPLATE.md`. For a change to a framework's output, "What
  changed" names the frameworks and why. Milestone PRs quote their parity-matrix numbers.
- A PR names and explains every golden output or expectation it changes under
  `tests/integration/cases`, like a Vue rendering change that moved every target's.

## Where to look next

The plan describes the target state, and the code is the truth for what is built: IR kinds in
`packages/ir/src/types.ts`, capabilities in `packages/codegen/src/target.ts`, live layers in
`LIVE_LAYERS` (`tests/integration/harness/quarantine.ts`) and diagnostic codes in
`packages/diagnostics/src/catalogue.ts`. Anything outside the built subset is rejected as UF1002
(`unsupported-syntax`) until its milestone lands. Read these as the work needs them:

- `docs/plan.md`: the architecture, cited as §n, P1–P8, G1–G7, L1–L15, M0–M10, C1–C4, D1–D13
  and R1–R14.
- `docs/status.md`: what each milestone delivered, which is next, and the ADRs each settled.
- `docs/adrs/README.md`, before you reopen a decision. An accepted ADR is newer than the plan.
  `docs/adrs/AGENTS.md` says how to record one.
- `packages/<name>/README.md`, before you change a package. Keep it true when the contract changes.
- `packages/target-<name>/AGENTS.md`, before you change what a target emits.
- `packages/{compiler,codegen,ir,diagnostics,unframework}/AGENTS.md`: the passes, a capability,
  an IR kind, a diagnostic and the umbrella's generated files.
- `tests/integration/README.md` and `AGENTS.md`, before you touch the corpus or the harness.
- `tests/e2e/AGENTS.md`, for the e2e apps and the sample design system.
- `apps/web/AGENTS.md` and `README.md`, for the site, the docs and the changelog.
- `.github/CONTRIBUTING.md` and `.changeset/README.md`.

## Code and prose

- **TypeScript and ESM, run directly by Node 24's type stripping.** `erasableSyntaxOnly` rules out
  enums, namespaces and parameter properties. Import local files with their `.ts` extension. Use
  `import type` for types (`verbatimModuleSyntax`). `isolatedDeclarations` needs explicit types on
  exports.
- **Tests.** Vitest 5 runs each package's `test/`. Files named `*.browser.test.ts` run in Chromium.
  The harness's own unit tests are `harness/*.unit.test.ts`.
- **Comments say why, not what.** Cite the plan (§, P, L, D) and the ADRs. Match the comment
  density of the code around you.
- **Prose** in docs, comments and messages is plain, with short declarative sentences and American
  spelling (analyze, normalize, behavior, artifact). Older comments and messages move to it when
  you next touch them. Code identifiers keep their own names, like `catalogue` and
  `CatalogueEntry`. Text quoted from the code stays exactly as the code emits it, so a diagnostic's
  title or description changes in `catalogue.ts`, in the diagnostics index and on the code's page in
  one commit.

### Docs pages

Every docs page, changelog entry and README here follows the UXFront
[docs structure](https://github.com/uxfront-com/.github/blob/main/DOCS.md), the same as the Open
Components, Styleframe and Inkline sites. It gives each page type its outline: how a page opens,
which sections it has and what they're called. The tables below add only what's Unframework's own,
and the structure check reads them.

Each page's type comes from the first row whose path matches it:

| Path                                                         | Page type       | Note                                                                                |
| ------------------------------------------------------------ | --------------- | ----------------------------------------------------------------------------------- |
| `apps/web/content/docs/1.getting-started/1.introduction.md`  | Introduction    |                                                                                     |
| `apps/web/content/docs/1.getting-started/2.installation.md`  | Installation    |                                                                                     |
| `apps/web/content/docs/2.components/*.md`                    | Concept         |                                                                                     |
| `apps/web/content/docs/3.reference/2.diagnostics/*.md`       | skip            | A diagnostic code's page has its own shape, which `apps/web/AGENTS.md` gives        |
| `apps/web/content/docs/3.reference/*.md`                     | Reference       |                                                                                     |
| `apps/web/content/docs/4.tooling/{1.configuration,2.cli}.md` | Reference       |                                                                                     |
| `apps/web/content/docs/4.tooling/*.md`                       | Concept         |                                                                                     |
| `apps/web/content/changelog/*.md`                            | Changelog entry |                                                                                     |
| `README.md`                                                  | skip            | Opens with a centered HTML logo and title, which the structure check can't read yet |
| `packages/*/README.md`                                       | README          |                                                                                     |

A heading starts with a capital only on its first word and on a proper noun, and an API name, a
command or a file name goes in code formatting, like `` ## `onMounted` ``. These are Unframework's
proper nouns, on top of the ones the docs structure lists. The milestones are the plan's:

| Proper noun    |
| -------------- |
| React Compiler |
| M2             |
| M3             |
| M4             |
| M5             |

The tests read these headings by their text, so they keep it. Rename one only together with the
file that reads it:

| Kept heading                  | Read by                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Syntax and components         | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| Setup and macros              | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| JSX and cross-component usage | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| Portability (capabilities)    | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| Styles                        | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| Types                         | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| Config and tooling            | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| Plugins                       | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| Internal                      | `tests/repo/test/diagnostics-page.test.ts:31`, against `BANDS` in `packages/diagnostics/src/catalogue.ts:18` |
| New                           | `apps/web/scripts/changelog.test.ts:12`                                                                      |
| Improved                      | `apps/web/scripts/changelog.test.ts:12`                                                                      |
| Fixed                         | `apps/web/scripts/changelog.test.ts:12`                                                                      |

  <!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
