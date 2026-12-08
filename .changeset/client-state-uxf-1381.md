---
"@unframework.dev/visual": minor
"@unframework.dev/diagnostics": patch
---

An example can declare the capabilities a state of it needs, with `@requires interactivity` in its doc comment (ADR-0137). `unframework visual` then skips it on a target whose cell for one of them is unsupported, like Astro for a checkbox that starts mixed, and compares it on the others. The cell's status is `skipped`, with the outcome `requires-capability` and the target's reason, in `report.json`, on the report page and on the CLI's line. Only a declared capability is excused, and a malformed `@requires` is UF7012 and excuses nothing.
