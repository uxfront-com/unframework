---
"@unframework.dev/target-qwik": patch
---

Stop Qwik from freezing the page when a list, or a slot that its component renders more than once, prints a number field or a text field with a `v-model` modifier. Every copy wrote its element into one signal that the component reads, so it rendered forever. Now the page mounts and an edit to one field shows in the others, as on Vue, and the field being typed in keeps a half-typed `-`. The output of such a field imports a new shared helper, `_unframework/modelCopies.ts`. A field printed once compiles to the same output as before.
