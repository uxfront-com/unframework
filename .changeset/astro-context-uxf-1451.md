---
"@unframework.dev/target-astro": minor
"@unframework.dev/diagnostics": patch
---

Support `provide` and `inject` on Astro. A provider wraps its markup in a shared component, `ContextScope`, which renders it inside a scope of Node's `AsyncLocalStorage`, and `inject` reads the scope it renders in, so a child in a provider's slot reads what the provider gives. The `context` and `reactive-context` cells are emulated, and their UF4001 warnings are gone. The server runtime needs `AsyncLocalStorage` from `node:async_hooks`: Cloudflare Workers have it by default from compatibility date 2026-08-04, and with the `nodejs_compat` flag before it. UF2032's and UF2033's descriptions now name Astro beside Qwik.
