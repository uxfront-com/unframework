# ADR-0177: A scoped run runs the cases whose files changed

- **Status:** Accepted, amended by ADR-0178
- **Date:** 2026-12-26
- **Plan:** §7.3, §7.6, P8; ADR-0050, ADR-0084, ADR-0160; amends ADR-0167 (a change inside one
  target's `src` keeps that target's whole lane, any other file keeps every lane, and the reference
  job always runs)

## Context

ADR-0167 scopes a local run by lane. A change inside one target's `src` keeps that target's lane,
and anything else, the analyzer, the IR and `codegen` included, starts all eight. A full run holds
9 to 12 GiB and about 32 Chromium processes (ADR-0160, ADR-0176), and runs that overlapped on the
shared Mac ended in memory kills and two watchdog panics between 23 and 24 December.

Most of those runs repeat a result the `compile` project already gives. Of the last 60 commits on
`main` that touched the compiler's or a target's source, at least 30 changed no committed golden
output, and 54 changed 158 or fewer of the 3,302 target outputs the cases hold.

Two rules the harness already has tie a page test to a case's committed files:

- The golden guard (plan §7.3) fails any module a page or server project compiles that is not its
  case's committed `__output__/<target>/` files, byte for byte. So a page test that passes ran the
  committed files.
- The `compile` project, which every run starts, fails a golden file that `compile()` no longer
  writes (L1, L2), and the compiler is deterministic (P8).

So a change to what `compile()` writes for a case shows up as a changed file in that case's folder,
and `compile` fails until the file is committed.

That covers `compile()`, and a page project calls more of the compiler than `compile()`. It loads
each module through the bundler plugin (`packages/unplugin`), which builds a `Project`
(`createProject` in `packages/compiler/src/project.ts`). The `Project` calls `compile()` for each
module, then adds work of its own, which `compile` never runs:

- the graph of a project's modules: `Project.compile`, `update` and `dependencies`;
- the copies of shared `.ts` modules that a module's output needs, from `Project.copies`;
- the joined and chained source maps, from `composeJoinedMap`, `withLineStarts` and `chainMap` in
  `packages/codegen/src/sourcemap.ts`.

A break there moves no case's file and leaves `compile` green. The guard still fails the page test,
since the plugin no longer serves the committed files, but only in a lane that runs. With
`Project.copies` broken to drop a copy, a scoped run kept no lane and ended green, and the
`modules/*` cases failed the guard on `vue`, `svelte` and `astro` once their page projects ran.

ADR-0167 turned down "a hash per (case, target) cell", since a wrong input passes a cell that should
have run. This rule keeps no hash and no list of a cell's inputs. It reads which committed files
changed, and the two checks above are what tie those files to what `compile()` writes.

## Decision

- A scoped run keeps a lane for each target with a changed case, and runs that lane's page projects
  (`browser:<target>`, `hydrate:<target>`) on those cases alone. `casesFor` in `scripts/scope.ts`
  holds the rules. Each changed file since the merge base:
  - a doc no test reads is ignored, as before;
  - a file inside `tests/integration/cases/<area>/<name>/` needs that case: on one target for a file
    under its `__output__/<target>/`, else on every target;
  - a file on `COMPILED_PATHS` needs nothing of its own. Those are the `src` of `analyzer`,
    `codegen`, `compiler`, `diagnostics`, `ir`, `parser`, `type-oracle` and every `target-*`, the
    IR's generated schema, each package's `test/`, the diagnostics' docs pages and `budgets.json`;
  - a toolchain (`TOOLCHAIN_PATHS`) and any other file runs every lane on every case, as before.
- A kept lane runs its `toolchain` and `ssr` projects whole: their test files sit in `harness/`,
  one for every case.
- The reference job runs the cases of every kept lane, so a follower's L10 finds its capture. With
  no lane kept it doesn't start. The node job always runs whole.
- `scopeSchedule` narrows a job with Vitest's path filters, `cases/<area>/<name>/` for each case and
  `harness/` for a lane's node projects, after the caller's own arguments. The parity reporter
  already marks a run with a path filter as partial.
- The `[uf:scope]` line names each lane that runs with its count of cases. The summary prints, and
  writes under `Not run`, `not run: <lane> (<projects>), <reason>` for each job left out and
  `run on <n> case(s) only (<cases>): <lane> (<projects>), every other: <reason>` for each one
  narrowed. A run with either line is `green (partial run)`, never `green`.
- What turns scoping off is unchanged: CI, an update run, a run that names its projects or its
  targets, and `UF_SCOPE=all`.

## Consequences

**Positive:**

- A change that moves no case's file runs the node job alone: 34 s and no browser on the shared
  Mac, against about 300 s for every lane (ADR-0160).
- A change to one spec file ran all eight lanes on that case in 72 s, with Chromium at 1.4 GiB and
  18 processes at its peak, single runs at a load of 11.
- Replayed over the same 60 commits, 24 are scoped, 17 of them to no lane, and the most any runs is
  81 of the 2,368 pairs of a spec file and a target. The other 36 touch something shared, 13 of them
  the targets page, and run every lane as before.

**Negative:**

- A scoped run does not test, in a page, the compiler code a page project runs outside `compile()`:
  `createProject` and its `Project`, and the source map helpers `composeJoinedMap`,
  `withLineStarts` and `chainMap`. A change to one of them that moves no case's file runs no lane.
  The package unit tests check it, for what they assert (`packages/compiler/test/project.test.ts`,
  the `sourcemap*` tests in `packages/codegen/test` and `packages/unplugin/test`), and the gate
  runs them. CI runs every lane on every case. `UF_SCOPE=all` runs them locally.
- A change under one case's `__output__/vue/` runs that case on Vue's lane alone, so each
  follower's pixel comparison with Vue (L10) is left to CI, as under ADR-0167.
- A page test also reads a few of the compiler's exports directly: each target's capability cells,
  `cssPropertiesOverlap` and `GENERATED_ID_PREFIX` from `ir`. A capability cell is covered, since
  `tests/repo` fails a cell that the targets page doesn't show, and that page runs every lane. A
  change to one of the others that moves no case's file is left to CI.
- A kept lane still runs its `toolchain` and `ssr` projects on every case, so a one-case change on
  every target still takes about a minute.
- A caller's path filter and the scope's add up, since Vitest runs a file any filter matches. A run
  that names a case no lane was kept for runs nothing in a browser. `UF_SCOPE=all` runs it.
- A green local run is a smaller part of the corpus than under ADR-0167. The summary says which
  part, and CI's parity job, which requires every cell, still marks the work done.

## Alternatives considered

- **A path filter for the `toolchain` and `ssr` projects too.** Their files hold every case, so it
  would be a test-name pattern, which also applies to the page projects in the same process.
- **Narrowing each page project's `include` from the environment.** The parity reporter would see a
  whole run, and report every cell that did not run as missing.
- **Keeping ADR-0167's rule for a target's `src`.** A target's output is guarded like any other, so
  the whole lane would rerun cells whose files did not change.
- **Scoping CI too.** CI's parity job is the one place every cell must run, so it stays whole.
