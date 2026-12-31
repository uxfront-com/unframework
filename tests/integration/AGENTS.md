# The integration corpus

How to run, extend and keep honest the corpus that verifies every output. `README.md` beside this
file is the full guide: a case, the layers and the rules that keep it honest.

## Commands

```sh
pnpm --filter @unframework.dev/integration test -- --project compile  # L1 and L2 only: the fastest corpus check
pnpm --filter @unframework.dev/integration test -- --project "toolchain:angular"   # L3, L4 and L5, one target
pnpm --filter @unframework.dev/integration test -- --project "ssr:svelte"          # L6, one target
pnpm --filter @unframework.dev/integration test -- --project "browser:vue"         # L7 to L11, and L13
pnpm --filter @unframework.dev/integration test -- --project 'browser:*' cases/state/counter   # one case, every browser project
pnpm --filter @unframework.dev/integration test -- --project compile -t 'state/counter'        # one case, a node project
UF_TARGETS=vue,react pnpm --filter @unframework.dev/integration test  # some targets only
UF_BROWSER=firefox pnpm --filter @unframework.dev/integration test -- --project 'browser:*'   # the nightly's run, in firefox or webkit
UF_FRAMES=real pnpm --filter @unframework.dev/integration test  # the browser's own frames, as the nightly runs, not the frame clock
UF_LANES=2 pnpm --filter @unframework.dev/integration test   # 2 target processes at once, not 3: less memory, more time (ADR-0160)
UF_SCOPE=all pnpm --filter @unframework.dev/integration test   # every lane on every case, whatever changed (ADR-0167)
UF_SCOPE=HEAD pnpm --filter @unframework.dev/integration test  # scope by uncommitted and untracked files alone
pnpm --filter @unframework.dev/integration budgets                   # L15: compile time and output size against budgets.json

# Commands that write artefacts (never in CI)
pnpm test:update                      # golden outputs and shared expectations; needs vue among the targets
pnpm test:baselines                   # the Linux screenshots and geometry, in Docker
pnpm test:baselines:download          # or the ones CI's Baselines job generated for this branch
pnpm test:baselines:check             # compare with them as CI does, in Docker
pnpm test:canaries                    # every live layer must catch its corruption: over an hour, so CI runs it
pnpm test:canaries L5 L8              # the canaries of some layers: the local check after a harness change
pnpm test:budgets:update              # remeasure and rewrite tests/integration/budgets.json
pnpm test:budgets:update -- --missing # measure only the cases with no budget, such as a new one
pnpm test:budgets:update -- --case state/counter   # measure only that case; repeatable
```

A local run is scoped by what changed since the merge base of `origin/main` (or `UF_SCOPE`) and
HEAD: a lane runs when a file of one of its cases changed, its `browser` and `hydrate` projects on
those cases alone, and its summary lists what did not run, with the reason. A change to the
compiler's source keeps a lane only through a case's files, so one that moves none runs no lane.
A change to the harness, a toolchain or a dependency runs every lane. So does a change to the
compiler code a page project runs outside `compile()`: `packages/compiler/src/project.ts`,
`packages/codegen/src/sourcemap.ts` and the `css.ts`, `tables.ts` and `html.ts` of `ir`. CI scopes a
pull request's lane jobs by the same rule, and runs every lane on every case in the merge queue, on
a push to `main` and by hand (ADR-0167, ADR-0177, ADR-0178). A run that names a project, applies a filter or sets `UF_TARGETS` is a partial run. Its summary
judges only what ran. `UF_TARGETS` still runs a case on the target the case names as its own
reference (ADR-0057). CI's parity job requires every (case, target, layer) cell, but on a scoped pull request, where it
requires the projects that ran and lists the rest as not run.

The matrix is in
`tests/integration/.reports/parity-matrix.md`, visual diffs in `.reports/diffs` and failure
screenshots in `.reports/failures`, which CI's `Integration: lane (<target>)` uploads as
`visual-diffs-<target>` when it fails. A path filter drops the `compile`, `ssr` and `toolchain`
projects, whose test files sit in `harness/`, not in a case's folder, so use `-t` for those.

`pnpm test:update` refuses while `CI` or `UF_CANARY` is set, and it deletes stale artifacts, so run
it on your own branch, after a commit, and read `git status` after. `pnpm test:baselines:download`
needs `gh`, and takes a `<run-id>` for an older run. A push cancels the CI run in progress, the
`Baselines` job with it, and starts again on the new head.

To read every target's output for one source without the harness, run this from
`tests/integration`, with the source's path in `f`:

```sh
node --input-type=module -e 'import {readFile} from "node:fs/promises";import {compile,createFileResolver,createSyntacticOracle,TARGET_NAMES} from "@unframework.dev/compiler";const f="cases/state/counter/Counter.uf.tsx";const root=process.cwd(),read=(p)=>readFile(p,"utf8").catch(()=>undefined),typeOracle=createSyntacticOracle({root,readFile:read});const r=await compile(await read(f),{filename:f,targets:TARGET_NAMES,resolve:createFileResolver({root,readFile:read,typeOracle}),typeOracle});console.log(r.diagnostics);for(const[t,fs]of Object.entries(r.outputs))for(const o of fs)console.log("==",t,o.path,"\n"+o.contents)'
```

It reads the `.uf.tsx` files the source imports through `createFileResolver`, and their types
through `createSyntacticOracle`, so it works for a case with several sources too, like
`fallthrough/rest-component`. Without a resolver, each import of a sibling source is UF1202.

## Never weaken a check

- A known failure goes in its target's `harness/quarantine/<target>.ts`, with a reason and an issue.
  A quarantined cell still runs and must still fail. An entry that starts to pass fails the run, so
  the list only shrinks.
- An entry with `browser: "firefox"` or `"webkit"` is for what that nightly engine can't do, and its
  reason names the limit (ADR-0191). A difference the harness or a target causes gets fixed.
- `harness/coverage-exemptions.ts` follows the same rule. Every IR kind, capability and diagnostic
  code needs a case, or an exemption with a reason.

## Add a corpus case

1. Create `tests/integration/cases/<area>/<name>/<Name>.uf.tsx`. A case may hold several sources,
   such as a child and its parent: `case.json` then names the main one, `"main": "Form.uf.tsx"`,
   and a test that needs slots or models mounts a harness parent written in `.uf.tsx` (ADR-0057).
2. Add `<name>.test.ts`, unless the case is in `diagnostics/`. Optionally add `case.json` for SSR
   scenarios and the expected axe rules.
3. Write the area, the name and every scenario in kebab-case. Name each scenario of `expectParity`
   with a string literal.
4. Write the new case's artifacts with these two commands. They run only that case, so they finish
   in under a minute and leave every other case as it was:

   ```sh
   pnpm test:update -- --project compile --project 'ssr:*' -t '<area>/<name>'   # __output__, diagnostics.json, ssr.*.html
   pnpm test:update -- --project 'browser:*' cases/<area>/<name>                # dom.*, aria.*, trace.*
   ```

   A change that touches every case, like one to a target or the harness, runs the whole corpus
   with `pnpm test:update`. Then run `pnpm test:budgets:update -- --missing` for the case's L15
   budget. It measures only the new case and leaves every other entry of `budgets.json` as it was.

5. Run `pnpm test:baselines:download` after CI's `Baselines` job, or `pnpm test:baselines`, for
   the screenshots and the geometry.
6. Review every new file.

A component that repeats another case's component, with its name and shape, fails the Angular page
projects' component ID check (ADR-0142). Give it a distinct name.

## Probes

Try each input a change could mishandle in a throwaway case or scratch file that you delete after,
and run it through `compile`, every live target's `toolchain:` project and lint (L5). Most fail only
in a framework's own type-checker or linter, with no compiler diagnostic. These inputs broke past
changes, so treat them as a floor:

- **Names.** A binding named like a reserved word or a framework's own name (`switch`, `props`,
  `ngValue`, `Astro`, `Props`), or like an import, prop, slot, emit or generated helper
  (`scopeAttributes`, `OwnProps`). Then the same name shadowed in a nested scope: a `switch` case,
  a `.map((step) => …)` parameter, a nested function.
- **Types.** A type reached only through `typeof`, `satisfies`, a constraint or a default. A type
  only a module constant uses, which the output must import, and export from the right file. A
  generic component whose helpers name `T`, a three-step constraint chain
  (`<T extends U, U extends V, V extends string>`), and both quote kinds in one constraint. Mapped,
  recursive and intersection types, enums, `readonly` and tuple rests, and a type-only import of a
  `.uf.tsx` file.
- **Functions.** A getter aliased or passed uncalled, an optional callback guarded before its call
  (`if (onPick) onPick(1)`), a parameter typed through an alias, `Function` or a call signature,
  and a callback called inside a nested synchronous callback.
- **Styles.** `:deep()` and `:slotted()` around nested rules, universal and escaped attribute
  selectors, quoted and `!important` animation names, unknown at-rules, fallback declarations, a
  `url()` holding `/*`, nested class arrays, style objects inside ternaries and a file name with a
  quote in it.
- **Shapes.** Declaration merging, method overloads, an `extends` cycle, `Omit` and `Pick` with
  numeric keys, `#` subpath imports and two copies of one package in the graph.
- **Sources and projects.** Two components in one source, a module constant holding a `---` line, a
  file created after the first compile, a workspace package reached through a symlink, a package
  imported under an npm alias and a nested `package.json` like a dual build's `dist/esm`.
