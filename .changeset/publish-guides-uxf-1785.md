---
"@unframework.dev/diagnostics": minor
"@unframework.dev/cli": minor
---

Link every diagnostic to its own page, for you and for your agent. Before, a printed diagnostic ended with one link, `see: https://unframework.dev/diagnostics/<code>`, which opened a long page that holds every code. Now that link opens a page about the one code, which says what the compiler found, how to repair the code and which command confirms the repair. `unframework check`, `unframework build` and the bundler plugin print a second link under it, `agent guide: https://unframework.dev/diagnostics/<code>.md`, which opens the same page as markdown, and `unframework check --format json` carries it as `guide`. `@unframework.dev/diagnostics` exports `guideUrl(code)`, `JsonDiagnostic` has a `guide` field, and `formatDiagnostic` leaves out both links with `docs: false`. The `AGENTS.md` that `unframework init` writes tells an agent to read the guide before it edits the source.
