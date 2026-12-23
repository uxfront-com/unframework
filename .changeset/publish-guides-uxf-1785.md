---
"@unframework.dev/diagnostics": minor
"@unframework.dev/cli": minor
---

Link every diagnostic to its repair guide. Before, a printed diagnostic ended with its `see:` link, which opens a long reference page that says what the code means. Now `unframework check`, `unframework build` and the bundler plugin print a second link under it, `guide: https://unframework.dev/guides/<code>.md`, and `unframework check --format json` carries it as `guide`. It opens a short markdown file, written for agents, that says what the compiler found, how to repair the code and which command confirms the repair. `@unframework.dev/diagnostics` exports `guideUrl(code)`, `JsonDiagnostic` has a `guide` field, and `formatDiagnostic` leaves out both links with `docs: false`. The `AGENTS.md` that `unframework init` writes tells an agent to read the guide before it edits the source.
