---
"@unframework.dev/codegen": patch
"@unframework.dev/target-angular": patch
"@unframework.dev/target-qwik": patch
---

Show a control's model again on Angular and Qwik when other code writes it back to the value it had: a watcher, a listener on an element around the control, a component's consumer, or the own listener of a checkbox, a radio or a `<select>`. The control kept what the person entered, and the model said something else. Now it shows the model, as on Vue, and so does a component's `v-model:name`. Text that nothing writes back stays as typed. Only a component whose own code can write the model back gets new code. Angular's output gets `_unframework/injectShowModel.ts`, in place of `showModelText.ts`, and `injectShowChildModel.ts`. Qwik's gets `_unframework/showModel.ts` and `passModel.ts`. `@unframework.dev/codegen` exports `writeBacks`, which finds those models, and its type `AnyModelAttribute`.
