# ADR-0151: Svelte's async-runtime spec files run last on their pages

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** §7.2 L8 and L12, §7.3, P2; ADR-0048, ADR-0092, ADR-0129; amends ADR-0101 (the harness's
  point 2: Svelte's spec files no longer share their pages in any order) and ADR-0106 (the
  sequencer moves more than one spec file per target)

## Context

`effects/pre-and-post` failed once on `hydrate:svelte` in a full run and passed every time it ran alone:
its post watcher counted the list before the list had rendered, `[[0]]` in place of `[[2]]`. It
looked like a race under load. It is an order.

- **A page carries a mode.** `browser:svelte` and `hydrate:svelte` run their spec files one after
  another on pages that keep their modules (ADR-0092, ADR-0106). A component that awaits at the top
  of its instance script compiles under `experimental.async` (ADR-0101), and the compiled module
  imports `svelte/internal/flags/async`. That turns on Svelte's async runtime for the rest of the
  page's life.
- **The mode reorders this case.** In the default runtime, a pre effect runs as Svelte walks the
  tree, so its write reaches the `{#each}` block before any post effect runs. In the async runtime,
  the pre effect runs after the walk, and its write goes into a later batch. The post effects of the
  current batch run first and count an empty list.
- **The order moved with the durations.** Vitest sorts a project's files by their cached durations,
  and each page takes the next file from the project's queue. Whether an async file ran before
  `effects/pre-and-post` on the same page changed from run to run.

An input event that lands before hydration's first effects is ruled out: the hydrate adapter calls
`flushSync()` right after `hydrate()`.

## Decision

- **Svelte's async-runtime spec files run after every other file of their project,** in
  `browser:svelte` and `hydrate:svelte`, in Vitest's own order among themselves. Every other Svelte
  spec file then runs under Svelte's default runtime, whatever the durations. The harness's
  sequencer (`harness/sequencer.ts`) holds them back as it does a `LEAVES_PAGE_UNUSABLE` file,
  which still runs last of all.
- **The outputs say which files they are.** A case is async-runtime when a `.svelte` file under its
  `__output__/svelte/` awaits at its top, by `awaitsAtTop`, the rule the toolchain compiles with.
  `@unframework.dev/target-svelte/toolchain` exports it, so the order and the compile option
  can't disagree, and a new case joins with no list to edit.

## Consequences

**Positive:**

- A Svelte spec file's runtime depends on its own case, never on the files that ran before it.
- It adds no page and loads no file twice.

**Negative:**

- The order relies on Vitest 5.1.2's browser pool, as ADR-0106's does: the pages of a project take
  their files from one queue, in the sequencer's order.
- A case whose async output isn't written yet isn't held back. The next run, with the output
  written, orders it.
- A watch run keeps its pages, so a file that reruns there can follow an async one.

**Open:**

- Svelte's output for a post watcher is still wrong under the async runtime, which an app turns on
  with its first async component. This record keeps that defect out of the other cases' results. It
  doesn't fix it.

## Alternatives considered

- **A fresh page for each Svelte spec file.** ADR-0106 turned it down for the hydrate projects,
  since it starved `-t` runs.
- **The async runtime on every Svelte page.** The corpus would stop testing the default runtime,
  which is the one most apps run.
- **A list of async cases in the harness.** It drifts: two cases outside `async-setup/` gained an
  async component between this change's plan and its build.
- **A retry or a longer timeout.** The failure is an order, so neither changes it, and the harness
  never retries a parity cell.

## Evidence

From `tests/integration`, with one page (`--maxWorkers=1`), `hydrate:svelte` ran
`async-setup/resolved` and `effects/pre-and-post`. The cached duration of `effects/pre-and-post` in
`node_modules/.vite/vitest/*/results.json` was set to 1, so Vitest's order put it second.

| Run                                                             | First file             | Result                                                                       |
| --------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------- |
| Before                                                          | `async-setup/resolved` | `expected [ [ +0 ] ] to deeply equal [ [ 2 ] ]` at `pre-and-post.test.ts:32` |
| After                                                           | `effects/pre-and-post` | 5 of 5 tests pass                                                            |
| `svelte/internal/flags/async` imported on every page, all files | any                    | 709 of 710 tests pass, and only `effects/pre-and-post` fails                 |

`harness/sequencer.unit.test.ts` pins the order and the cases the rule finds.
