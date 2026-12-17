---
"@unframework.dev/target-react": patch
---

Write a bound field before the listeners around it on React. An `onInput` or `onChange` on an element around a field, like a form's, read the value from before the edit, and what it wrote back was lost. Now it reads the new value, and the field shows what it left, as on Vue. Text fields write in `onInput` in place of `onChange`, and a `v-model_lazy` field writes on the DOM's `change` in place of `blur`, so Enter commits it. An element that listens to `change` also hears a `<select>` in its `onChange`, through a new shared helper, `_unframework/fromSelect.ts`. It no longer hears a `<select>` that React didn't render, like one set with `innerHTML`. A test that fires a lone `change` event on a text field, as `fireEvent.change` does, has to fire `input`, and one that fires a lone `blur` on a lazy field has to fire `change`.
