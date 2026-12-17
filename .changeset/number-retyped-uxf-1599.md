---
"@unframework.dev/target-angular": patch
"@unframework.dev/target-qwik": patch
---

Keep a minus sign, a decimal point or an `e` typed over a number in an `<input type="number">` with a `v-model`. The field lost it on Angular and Qwik, so `-5` became `5`, `2e0` became `0` and, in Chromium on macOS, `1.5` became `5`, in the field and in the model. Now both hold the number that was typed, as on Vue. Angular's output binds `[ufNumberText]` in place of `[value]` on a number field, through a new directive, `_unframework/NumberText.ts`. In Qwik's output, `shown` of `_unframework/modelText.ts` returns `undefined` where the field is to keep text that reads as empty.
