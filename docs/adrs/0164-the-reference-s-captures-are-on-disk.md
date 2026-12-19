# ADR-0164: The reference's captures are on disk

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** §7.2 L10, §7.3; ADR-0057, ADR-0091, ADR-0160; amends ADR-0019 (the reference's
  captures in the same run reach the followers in memory) and ADR-0091 (which spec files the
  reference finished, in memory)

## Context

ADR-0019 has the reference's browser project publish its live capture, and each follower compare
with it, through a map in Vitest's main process. ADR-0091 keeps which spec files the reference
finished the same way. ADR-0160 runs each target in a process of its own, so neither reaches a
follower.

## Decision

- When the reference publishes a capture, live or in an update run, it also writes a record of it,
  the PNG's path and the geometry, to `<liveDir>/.captures/<key>.json`. A follower takes the
  capture from its own process when it has one, and from the record otherwise.
- When a case's reference finishes the case's spec file, it also writes an empty mark,
  `<liveDir>/.finished/<target>/<case>`. A follower reads it where its own process has no record.
- The live directory is the run's, `.live/<run id>/`, so a record never outlives its run's
  scratch output, and the processes of one run share it through the scheduler's run id.
- `writeIfChanged` writes a temporary file and renames it over the path, so a reader in another
  process sees the old file or the new one, never half of one.
- `HarnessContext.referenceProjects` names the reference browser projects another process holds,
  by target: a follower whose process lacks the reference's project names it from there.

## Consequences

**Positive:**

- A follower in any process compares with the reference's capture from the same run, and tells
  `reference-not-run` from `missing-reference-capture` as in one process.

**Negative:**

- A run writes one small file per reference capture and per finished reference spec file.

## Alternatives considered

- **Each process capturing the reference itself.** The reference's pages would render in every
  lane, and the followers would compare with captures from different processes.
- **A server in the scheduler that holds the captures.** More moving parts than files in a
  directory every process already shares.
