---
"@unframework.dev/target-solid2": patch
---

Keep the text someone is typing in a Solid 2 field when another attribute of the field changes. A `v-model_lazy` field was emptied, `v-model_trim` and `v-model_number` fields lost a space or a decimal point, a date field couldn't be filled in by keyboard, and an email field put a space in the wrong place. Solid 2 writes a bound `value` again each time one of the element's attributes changes, so the output now writes the first value once and the `modelText` helper keeps the field in step with its model. Date, time, email and URL fields, and a field whose own `onInput` writes its model back, now compile to `modelText` too. Clearing a field from its own `onInput` no longer logs `UNCOMMITTED_INPUT_OVERWRITTEN`.
