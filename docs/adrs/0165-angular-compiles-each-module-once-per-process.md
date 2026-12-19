# ADR-0165: Angular compiles each module once per process

- **Status:** Accepted
- **Date:** 2026-12-19
- **Plan:** §7.3, §8.2, P2, R5; ADR-0129, ADR-0159; amends ADR-0027 (each `ngtscVirtual` plugin
  compiles the modules it transforms) and ADR-0093 (the pool compiles every request it gets)

## Context

Since ADR-0159 a target's lane runs in one process, so Angular's `ssr`, `browser` and `hydrate`
projects share one compile pool (ADR-0093). Each project's Vite server still has its own
`ngtscVirtual` plugin, and the pool compiled every request a plugin sent. The three projects ask for
the same modules, with the same generated source, so each module compiled three times. Angular's
lane set the time of a full local run: 291 of its 352 s on the shared Mac.

## Decision

- The pool keeps each compile's outcome for as long as it lives, one process, keyed by a hash of
  everything the worker reads: the module's id, every source and sheet in the request, the
  resolved children and the declaration paths. The plugin that sent it is not in the key, since
  every plugin compiles with the same options.
- A request whose key matches an earlier one gets that outcome, or waits for it while it runs, and
  reaches no worker.
- A compile that fails, or whose worker dies, is not kept: the next request with its key compiles
  again.
- Each worker keeps its program per plugin, as ADR-0093 says. The golden guard runs before the
  compile, in the unframework plugin, and is unchanged.

## Consequences

**Positive:**

- A module compiles once per process. On the shared Mac, `UF_TARGETS=vue,angular UF_LANES=2` took
  Angular's lane from 219 s to 145 s, measured in one window.
- The key is the text ngtsc compiles, so a module whose source, child or sheet changed compiles
  again, and a canary's corrupted module has a key of its own.

**Negative:**

- The process holds every outcome, the JavaScript and its source map, until it exits. The same
  run's peak footprint was 7.5 GiB, against 8.1 GiB on the base.
- A module whose compile depends on something the request doesn't carry, a declaration file's
  content on disk, isn't compiled again when that changes in the same process. ADR-0064's
  declarations don't change while a run lasts.

## Alternatives considered

- **One program per worker for every plugin, with the parsed sources kept.** Measured on top of this
  decision, Angular's lane took 145 s again, and Angular's incremental compile reused a component's
  old stylesheet when only the sheet changed. It gained nothing and could serve a stale module.
- **A cache on disk across runs.** ADR-0129 turned that off after a canary was judged on the
  previous canary's modules. This one lives in one process.
- **Programs built from the committed `__output__/angular/` files.** It would make the committed
  files a second source of what ngtsc compiles, which the golden guard exists to prevent.
