---
"@unframework.dev/diagnostics": minor
"@unframework.dev/cli": minor
---

Point every diagnostic to its repair guide. Before, a printed diagnostic ended with its `see:` link, so an agent needed a web request to learn more. Now `unframework check`, `unframework build` and the bundler plugin print `guide: node_modules/@uxfront/unframework/dist/guides/<code>.md` under that link, and `unframework check --format json` carries the same path as `guide`. `@unframework.dev/diagnostics` exports `guidePath(code)`, `JsonDiagnostic` has a `guide` field, and `formatDiagnostic` leaves out both lines with `docs: false`. The `AGENTS.md` that `unframework init` writes tells an agent to open the guide before it edits the source.
