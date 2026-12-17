---
"@unframework.dev/target-react": patch
---

Call a model's change callback, like `onValueChange`, as the parent last passed it when deferred code writes a `defineModel`: a native listener, like a checkbox's `onChange`, a timer, a watcher's cleanup, a function passed as a value, or code after an `await`. The output called the callback of an earlier render there, so one that read its parent's props or state saw old values. The component now keeps the callback in a ref, like `onValueChangeRef`, as it already does for an event that deferred code emits. A component that writes its models only in React's own event props compiles as before.
