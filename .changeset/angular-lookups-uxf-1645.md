---
"@unframework.dev/target-angular": patch
---

Speed up the Angular toolchain's compiles by remembering what the disk says under `node_modules` for the rest of the process. Before, each module's compile looked up every Angular and TypeScript file again, which was most of its time. Now a lookup under `node_modules` runs once per process, so the Vite plugin, `frameworkCompile` and `typecheck` from `@unframework.dev/target-angular/toolchain` give the same results sooner. A package installed or removed under `node_modules` while that process runs isn't seen until it restarts.
