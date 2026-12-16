---
"@unframework.dev/target-angular": patch
"@unframework.dev/target-qwik": patch
"@unframework.dev/target-react": patch
---

Show the model again when a text field's own listener writes it back to the value it had, like a tag field that empties after each tag. The field kept the typed text on React (with `v-model_trim`, `v-model_number`, a number input, or a `v-model_lazy` field's `onBlur`), on Angular (every text field) and on Qwik (a `v-model_lazy` field committed with Enter). Now it shows what the listener left, as on Vue, and still keeps text that's half typed. In React's output, `onChange` and `onBlur` of `_unframework/useModelText.ts` return a function that the field's handler calls last. Angular's output gets a new helper, `_unframework/showModelText.ts`, and Qwik's `_unframework/modelText.ts` has a new `cast` method.
