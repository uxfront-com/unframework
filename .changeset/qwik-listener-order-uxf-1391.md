---
"@unframework.dev/target-qwik": patch
---

Run every listener of an element before the listeners around it on Qwik. A form's `onChange` heard a change before the consumer of the component inside it did, and before a field's own `onChange` where the field had a `v-model`. An element's listeners of one event now run in one `$` handler: the `v-model`'s write, the element's own listeners, then the consumer's. A consumer's `preventDefault()` now runs as Qwik dispatches the event, so it also works on the first event, before the component's code has loaded. The output imports two new helpers for this, `runListeners` and `syncListeners`, from `_unframework/runListeners`. A field whose `v-model` state is named `element` now writes its model too.
