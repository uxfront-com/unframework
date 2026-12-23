---
"@unframework.dev/target-vue": minor
---

Run the Vue type check on TypeScript 7.1 through Vue's own `@vue/content-mapper`. The `typecheck` of `toolchain`, which `@unframework.dev/target-vue/toolchain` exports, ran `vue-tsc` before. Now it runs `tsc --runExternalCode`, which takes about a third of the time, and rejects a number input whose model is typed `number` alone, since clearing the field writes `""`. Compiled components and `unframework build --package` don't change, and the packager still uses `vue-tsc`. **Breaking:** a project that calls `typecheck` has to install TypeScript 7.1 as `@typescript/native` (`npm:typescript@7.1.2`) and `@vue/content-mapper` (`4.0.0-alpha.16`), and add `"contentMappers": [{ "package": "@vue/content-mapper" }]` to its `tsconfig.json`.
