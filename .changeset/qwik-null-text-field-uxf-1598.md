---
"@unframework.dev/target-qwik": patch
---

Empty a text field when its `v-model` becomes `null` or `undefined`. The field kept the text the person had typed while the model held nothing, since Qwik removes the `value` attribute for either and leaves the field's text. The output now binds `value={currentNote ?? ""}` on an `<input>` or a `<textarea>` whose model may be `null` or `undefined`, so its server HTML has an empty `value` there. A field whose model can't be either compiles as before.
