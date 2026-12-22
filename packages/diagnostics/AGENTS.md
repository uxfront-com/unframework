# Diagnostics

How to add a `UF` code to the catalogue in `src/catalogue.ts`. The root `AGENTS.md` holds the rule
behind it (Loud, never silent).

## Add a diagnostic

1. Add an entry to `catalogue.ts` in its band (UF1 syntax, UF2 setup, UF3 JSX, UF4 portability,
   UF5 styles, UF6 types, UF7 config, UF8 plugins, UF9 internal). Give it a unique kebab-case
   `name`, a severity, a one-line title and a Markdown description that says how to fix the
   problem.
2. Never reuse or renumber a code.
3. Report it at the exact span.
4. If a mechanical rewrite exists, attach a fix with a confidence of `safe` or `likely`. The tests
   apply every fix and compile the result again.
5. Add a `cases/diagnostics/<name>` case that triggers it, or an `EXEMPT_CODES` entry with a reason.
6. Add its section to `apps/web/content/docs/3.reference/2.diagnostics.md`, under its band, with
   the catalogue entry's text and the anchor `[UFxxxx]{#UFxxxx}`: `docsUrl()` links
   `/diagnostics/UFxxxx`, which redirects there. `tests/repo` fails a section that differs from
   its entry.
7. Write its repair guide, `packages/unframework/guides/<code>.md`, in the format
   `packages/unframework/AGENTS.md` gives. `guidePath()` points every printed diagnostic there, and
   the umbrella's tests fail a code with no guide (ADR-0171).
