# The target kit

What every target builds on: capabilities, the printers, oxfmt and the helpers an output may
carry. The root `AGENTS.md` holds the rules (Deterministic, Targets and the IR).

## Formatting and helpers

oxfmt formats code only: TS, TSX and JS files, Vue's and Svelte's script blocks and Astro's
frontmatter (ADR-0041). Markup keeps the printer's whitespace-safe layout, because whitespace in a
template changes the DOM (ADR-0026).

An output imports only its framework. A helper lives once per output tree, in a generated module in
`_unframework/` that each output imports by a relative path, unless it can't be shared, and then it
is printed inline (ADR-0121). The one exception is a module a Vite plugin registers, whatever the
engine: an import under a `passThrough` prefix (`virtual:` by default) reaches every output as
written, and that plugin resolves it (§4.4, ADR-0004, ADR-0064). Its module may import the engine's
own runtime, such as `@styleframe/runtime`. A type import is erased, so an output imports the types
the source imports by name, a package's included (ADR-0067).

## Add a capability

1. Add it to `CapabilityName` and `CAPABILITY_NAMES`.
2. Give it a cell in each of the seven targets.
3. Cover it with a case, or with an `EXEMPT_CAPABILITIES` entry.
