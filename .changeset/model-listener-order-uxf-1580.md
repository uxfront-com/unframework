---
"@unframework.dev/target-react": patch
"@unframework.dev/target-solid2": patch
---

Write a `v-model` before every listener of its event in three places where a listener still read the old value. On React, a `v-model_lazy` field with its own `onChange` was written as it lost focus, after the listener, and the write replaced what the listener had set. Now the field's `change` listener writes the model first, so it can trim or uppercase the value, and Enter commits the field. On React, a text field that is its component's root now writes in `onInput` in place of `onChange`, so a consumer's `onInput` reads the new value. On Solid 2, a consumer's `onChange` on a component whose root is a `v-model_lazy` field now runs after the write. React's output gets a new helper, `_unframework/useModelDraft.ts`, and `_unframework/useModelText.ts` also exports `looseToNumber` and takes React's `SyntheticEvent` in its `onChange`.
