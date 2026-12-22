---
"@unframework.dev/target-solid": patch
"@unframework.dev/target-qwik": patch
---

Start a slider component at its model when its consumer passes `max`, `min` or `step`. With a `v-model` of 150 inside the component, `<Fader max={200} />` showed 100 on Solid, and on Qwik where the slider spreads `{...rest}` inside the root or renders in a list. The browser had fitted the value to its default bounds before the consumer's arrived. Now the slider's `value` prints after the spread of what the consumer passes, as `value={others.value ?? untrack(level)}` on Solid and `value={attributes.value ?? …}` on Qwik. A `value` that a native app passes still wins. One that is `null`, or on Qwik `undefined`, now shows the model instead of the middle of the range.
