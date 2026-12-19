---
"@unframework.dev/testing": minor
---

Add `runId` and `referenceProjects` to `createHarnessRun`'s options and `referenceProjects` to `HarnessContext`, so several processes can run one harness run: they share its scratch directories, and a follower in one process tells a reference in another that never finished a case (`reference-not-run`). Before, a follower read the reference's L10 captures and finished spec files only from its own process. Now the reference also records them under the run's `liveDir`, and a follower reads them from there. `specFinished` takes the run's `liveDir` as an optional fourth argument, `writeSummary` and `summarise` take `requiredProjects`, which fails a run where one of those projects wrote no matrix, and `mergeMatrices` merges cells in project order, whichever run ended first. `writeIfChanged` now writes a temporary file and renames it, so a reader never sees half of one.
