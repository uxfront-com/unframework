# ADR-0179: A project keeps its analyses until an update

- **Status:** Accepted, amended by ADR-0181 and ADR-0182
- **Date:** 2026-12-26
- **Plan:** §5.10, §8.6, P2, P8; ADR-0067, ADR-0071, ADR-0075, ADR-0111; amends ADR-0113 (a static
  build rewrites each example once, not on each read) and ADR-0118 (a project's compiles share one
  session until an update, not one per compile)

## Context

`unframework preview build` slowed down faster than a project grew. Inkline's preview, 533 examples
on 7 targets, took 953 seconds on one machine. Building React alone compiled 668 files, read
sources 55,768 times and analyzed child components 59,353 times. The same work ran again in three
places:

- **Each read of an example compiled it.** The preview's `transformSource` (ADR-0113) made a new
  resolver and a new type oracle on every call, so every component under the example was parsed and
  analyzed from nothing. The plugin calls it each time it reads the file.
- **The plugin never found a rewritten example current.** It compared the text on disk with the text
  it compiled, which has the controls bound. The two never match, so every request took the slow
  path and read everything again.
- **A project forgot its children after each compile.** Its session (ADR-0118) ended once nothing
  was in flight, so the next module analyzed the same children again.

A later component builds on earlier ones, so each new example reaches more of them.

## Decision

- **A project's compiles share one session until `update`.** Each file is read, and each child
  analyzed, once for all of them. `update` starts a fresh session. ADR-0071 already gives a caller
  that changes a file without `update` the last result, and that now covers a child of a module the
  project hasn't compiled yet.
- **`resolve()` keeps a session only while a call is in flight.** It has no `update` to rely on, so
  the next call sees each file as it is then. It no longer shares the session of a compile that runs
  at the same time.
- **`immutable` says the files never change.** With it, `createFileResolver`'s `resolve()` keeps its
  session for good. Only the static preview and the preview's catalogue, which is read once, pass it.
- **A static build rewrites each example once.** `staticExampleTransform` keeps one resolver, one
  oracle and one rewrite per example for every target. The dev servers keep `exampleTransform`,
  which reads the children on each call, so they still see an edit to a child.
- **The plugin compares like with like.** It checks that a compile is current against what
  `transformSource` gives, as it does when it hands a change to the project.
- **Nothing keeps a failed read.** The session and the syntactic oracle forget a read that throws,
  and the preview's reads throw on any error but a missing file. A static build keeps no answer for
  an example it could not rewrite.

## Consequences

**Positive:**

- The work follows the number of modules, not the number of paths between them. What is compiled
  doesn't change, so no output changes.
- `unframework build` and the bundler plugin share a project's analyses too.

**Negative:**

- A caller of `createProject` that edits a file and never calls `update` now gets the old child in a
  module it compiles for the first time. The plugin compares every file a compile reached with the
  disk and calls `update`, and `unframework build` compiles each project once.
- An edit made while `unframework preview build` runs may be missed.
- A project holds the text of each file it read until the next update.

## Alternatives considered

- **Build the targets in parallel.** It hides the growth, needs more memory, and shares `NODE_ENV`
  between builds that set it (ADR-0111).
- **Skip the plugin's check against the disk in a build.** It saved little more, and needs an option
  for Astro, whose static renders come from a dev server.
- **Cache each parsed file by its text.** The kept session already parses a child once, without
  sharing a syntax tree between passes.
