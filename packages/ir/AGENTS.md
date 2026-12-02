# The IR

How to change the IR, the plain-JSON contract between the analyser and the targets. The root
`AGENTS.md` holds its rules (Targets and the IR) and what changes with it.

## Add an IR node or attribute kind

1. Change `types.ts`, the builders, `walk` and the invariants in `packages/ir`.
2. Run `pnpm --filter @unframework.dev/ir generate`.
3. Map the kind to a capability in `packages/codegen/src/capabilities.ts`. The records there fail
   type-checking until you do.
