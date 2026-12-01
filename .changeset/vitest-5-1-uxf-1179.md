---
"@unframework.dev/testing": patch
"@unframework.dev/visual": patch
"@unframework.dev/type-oracle": patch
---

Move the `vitest` peer to 5.1.2, and the `@vitest/browser-playwright` peer of `@unframework.dev/testing` and `@unframework.dev/visual` to 5.1.2 too. Every project `defineTestConfig` builds, and so every project `unframework visual` runs, turns Vitest's module cache off (`fsModuleCache: false`): Vitest 5.1 turns it on by default, and its key leaves out `unframework.config.ts` and the compiler's version, so a run could test what an older compiler wrote. A toolchain that sets `test.fsModuleCache` now throws, as for any option `defineTestConfig` owns.
