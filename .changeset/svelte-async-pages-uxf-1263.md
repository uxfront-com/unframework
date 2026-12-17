---
"@unframework.dev/target-svelte": minor
---

Export `awaitsAtTop` from `@unframework.dev/target-svelte/toolchain`. It takes `parse` from `svelte/compiler` and a component's code, and tells whether the component awaits at the top of its instance script. The toolchain compiles such a component with Svelte's `experimental.async`, which turns on Svelte's async runtime for the whole page, so a test setup that shares pages can now find those components by the same rule.
