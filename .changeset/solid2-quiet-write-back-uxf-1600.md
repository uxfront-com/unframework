---
"@unframework.dev/target-solid2": patch
---

Stop Solid 2's false warning about lost input when a listener writes a `v-model` back. A checkbox, a radio, a select or a text field showed the right state, and Solid's development build still logged `UNCOMMITTED_INPUT_OVERWRITTEN` when its own listener, a listener around it or the consumer of a `defineModel` refused or corrected the change. Now nothing is logged. Those controls write their first state once, and a helper keeps them in step: `modelText`, `selectOptions` or the new `modelChecked`. Every control on a `defineModel` uses one, so its output changes. A select also follows an option's text when that text is its value, and a multiple select on an array of numbers matches its options as Vue does. With `inheritAttrs: false`, a root control prints one `ref` for its helper and its consumer's, where it printed two.
