# ADR-0182: A static preview builds its targets in parallel

- **Status:** Accepted
- **Date:** 2026-12-27
- **Plan:** §8.6, §9 M7; amends ADR-0111 (several targets build at once, and `NODE_ENV` is set only
  in the process that builds) and ADR-0179 (its rejected parallel build)

## Context

`unframework preview build` built its targets one after another, in one process. Inkline's full
preview, 541 examples on 7 targets, took about 89 seconds on a 14-core Mac. Angular alone takes about
45, so most of the rest is time the other targets spend waiting.

ADR-0179 rejected parallel builds for three reasons. They hid work that grew faster than the
project, which ADR-0179 and ADR-0181 have since fixed. They need more memory. They share one
`NODE_ENV`, which the build sets (ADR-0111).

## Decision

- **Each target builds in a process of its own,** started in the project's order when a slot is free.
  The process ends with its target, so its memory goes back to the machine.
- **The limit** is `--concurrency <n>`, else `preview.concurrency` in the config, else
  `availableParallelism()`. It's a whole number from 1. The dev server refuses the option.
- **With a limit of 1, or one target,** the build runs in the caller's process, as before. A build of
  references alone starts no process.
- **A process gets the root, the site's directory, the target and the catalogue,** which is read
  once. It loads the config itself, since `vite` is a function, and sets `NODE_ENV` after that, as
  the build in one process does. It repeats the examples' rewrites, about a second for Inkline's.
- **Every line a process writes gets its target in front,** like `[react] `, on the stream it was
  written to.
- **The first target that fails stops the others,** and no other starts. The error starts with
  `<target> failed to build:`. One for a process that a signal ended names the signal, and says to
  lower `--concurrency`.
- **A process whose parent is gone ends too.**

## Consequences

**Positive:**

- On a 4-CPU GitHub runner, Inkline's full preview took 192 seconds in place of 245, by the median of
  3 builds each. The peak memory went from 3.3 GB to 4.7. A build limited to 8 GB took 194. On that
  Mac, with 4 at once, it took 57 seconds in place of 89. The site is the same.
- The caller's `NODE_ENV` doesn't change while a parallel build runs.

**Negative:**

- A machine with many cores builds every target at once, which needs more memory. The setting lowers
  it.
- Two processes may write one file, when a project's plugin writes to the project on each build. A
  concurrency of 1 avoids it.
- A script that reads a target's output sees the names in front.

## Alternatives considered

Each was tried on Inkline's full preview, on the same Mac.

- **One process for every target.** The compiler and most plugins run on one thread, so 4 at once
  still took 66 seconds, and nothing tells the targets' output apart.
- **Worker threads, or processes kept for the next target.** Both took about as long as a process per
  target in the same order, and peaked at 7.4 and 8.5 GB.
- **Angular first.** It saved about 9 seconds more, and peaked at 6.9 GB in place of 4.9. Cloudflare's
  build machine has 8.
- **A default that follows the machine's memory.** What a target needs depends on the project, so the
  setting and the error cover it.
