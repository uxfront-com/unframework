# Where the project is

What each built milestone of `docs/plan.md` delivered, and which is next. The plan describes the
target state, and the code is the truth for what is built (`AGENTS.md`, "Where to look next").
Update this page in the pull request that finishes a milestone.

## Milestones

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

## Decisions by milestone

An accepted ADR is newer than the plan: where the two differ, follow the ADR. ADR-0018 to
ADR-0033 record what the M0 spikes and build settled, ADR-0034 to ADR-0044 what M1 settled,
ADR-0045 to ADR-0052 what M2 settled, ADR-0053 to ADR-0060 what M3 settled, ADR-0061 to ADR-0066
what M4 settled, ADR-0067 to ADR-0071 what M5 settled, ADR-0074 to ADR-0080 what M6 settled,
ADR-0085 to ADR-0089 what M7 settled, and ADR-0094 to ADR-0102, ADR-0106, ADR-0108 and ADR-0109
what M8 settled. The index in `docs/adrs/README.md` lists them all.
