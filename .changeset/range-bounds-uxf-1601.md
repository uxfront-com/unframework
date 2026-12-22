---
"@unframework.dev/codegen": patch
"@unframework.dev/target-solid": patch
"@unframework.dev/target-solid2": patch
"@unframework.dev/target-qwik": patch
"@unframework.dev/target-angular": patch
---

Start a slider at its model when its `min`, `max` or `step` is bound. An `<input type="range">` with a `max` of 200 and a `v-model` of 150 showed 100 on Angular, on Solid 2 when the `max` came after the `v-model`, and on Solid and Qwik when the slider was also its component's root. The browser had fitted the value to its default bounds before the real ones arrived. Now the value is written after the bounds, so Solid, Solid 2 and Qwik may print a slider's `v-model` after them, and Angular binds the `NumberText` directive on every slider. `JsxDialect` in `@unframework.dev/codegen` gets an optional `writesInOrder`, which asks for that order.
