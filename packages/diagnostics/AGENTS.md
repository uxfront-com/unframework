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
6. Add its row to the index, `apps/web/content/docs/3.reference/2.diagnostics.md`, under its band,
   with the catalogue entry's name and title. The code links to its page and keeps the anchor
   `{#UFxxxx}`.
7. Write its page, `apps/web/content/docs/3.reference/2.diagnostics/<code>.md`, in the format
   `apps/web/AGENTS.md` gives. It opens with the entry's text, and then says how to repair the
   code. `docsUrl()` and `guideUrl()` link every printed diagnostic to it, and `tests/repo` fails a
   code with no row or no page, and text that differs from its entry (ADR-0173).
