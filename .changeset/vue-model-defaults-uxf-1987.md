---
"@unframework.dev/target-vue": patch
---

Write a model's array or object default as a function in Vue's output, so it type-checks. Before, `defineModel<string[]>("selected", { default: [] })` kept `default: []`, which `vue-tsc` rejects, since Vue's types only take an array or an object from a function that returns it. Now the output has `default: () => []`, or `default: () => ({ from: 1 })` for an object, and each instance of the component starts with its own copy. Strings, numbers, booleans and `null` stay as you wrote them, and so do the defaults of props.
