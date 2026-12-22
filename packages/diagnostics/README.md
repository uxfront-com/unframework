# @unframework.dev/diagnostics

Diagnostics for the Unframework compiler (plan §5.9):

- **`Diagnostic`:** a stable `UF` code, a severity, a message, a span, related spans, help and
  machine-applicable fixes with a confidence (`safe` or `likely`). Passes report diagnostics and
  never throw.
- **The catalog:** every code, documented. Codes are grouped in bands (`UF1xxx` syntax and
  components, `UF2xxx` setup and macros, … `UF9xxx` internal) and are never reused.
- **Output:** `formatDiagnostic` renders a code frame for people. `toJsonDiagnostics` and `toSarif`
  serve agents and CI. The frame and the JSON carry the code's page, `docsUrl()`, and the path of
  its repair guide, `guidePath()`, which `@uxfront/unframework` installs (ADR-0171).
  `toJsonDiagnostics` and `toSarif` need the source of every diagnostic's file, and throw instead
  of writing a position the file doesn't have. SARIF locations are `file:` URIs for absolute paths
  and `%SRCROOT%`-relative URIs otherwise, percent-encoded.
- **Fixes:** `applyEdits` and `applyFixes`.
