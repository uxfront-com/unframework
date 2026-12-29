---
"@unframework.dev/target-svelte": patch
---

Apply a control whose prop starts unset in a Svelte preview. When an example left a prop out and its component read that prop in one place, setting the prop's control changed nothing in Svelte, while the same control worked in Vue. The example now shows the value you set, and returns to its unset look when you clear it. The `mount` of `@unframework.dev/target-svelte/toolchain/client` and the `hydrate` of `@unframework.dev/target-svelte/toolchain/hydrate` both get the fix in their `rerender`, so a test that rerenders with a prop it left out at mount sees it too.
