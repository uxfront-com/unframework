---
"@unframework.dev/target-angular": patch
---

Speed up the Angular toolchain's Vite plugin by compiling each module once per process. Before, every Vite server built with `vite(...)` from `@unframework.dev/target-angular/toolchain` compiled the modules it served on its own, so a process running the `ssr`, `browser` and `hydrate` projects compiled each module three times. Now a module that another server in the same process already compiled, from the same sources, sheets and children, gets that compile's code, source map and diagnostics, and a module whose source changed compiles again.
