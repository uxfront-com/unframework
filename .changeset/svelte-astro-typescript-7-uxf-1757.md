---
"@unframework.dev/codegen": minor
"@unframework.dev/target-svelte": minor
"@unframework.dev/target-astro": minor
---

Type-check Svelte and Astro output with TypeScript 7.1. The `typecheck` of `@unframework.dev/target-svelte/toolchain` ran `svelte-check`, and the one of `@unframework.dev/target-astro/toolchain` ran `astro check`, both on TypeScript 6. Both now run TypeScript's own `tsc` through the framework's content mapper, which gives the answer sooner. Svelte's check now also covers files under `node_modules`, and Astro's reports an error in a file that a component imports. In `@unframework.dev/codegen/toolchain-node`, `typecheckWithTsgo` takes options for a content mapper and rejects a relative path, and `unresolvedImports` is new. The compiler, the command line and the output are unchanged. **Breaking:** if you call either `typecheck`, install `@typescript/native` as `npm:typescript@7.1.2` in the toolchain directory, with `@sveltejs/ts-content-mapper` 0.2.2 or `@astrojs/ts-content-mapper` 0.2.1, and name that mapper under `contentMappers` in its `tsconfig.json`.
