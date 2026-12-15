---
"@unframework.dev/target-solid": patch
"@unframework.dev/target-solid2": patch
---

Write a `v-model` before its control's own listeners of the same event, like `onChange` beside `v-model` on a checkbox. The output had the event prop twice, so Solid 1.9 ran the listener before the write or lost it, and Solid 2 never wrote the model. Now one handler writes the model, then runs the listener. Where the control has several listeners of the event, or a `once` one, its `ref` adds the write, then each of them. On Solid 2, a component's own native listeners that its root adds from the `ref`, like `onChange` with `onChangeOnce`, also run before its consumer's.
