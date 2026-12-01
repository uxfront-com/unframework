---
"@uxfront/unframework": minor
"@unframework.dev/ir": minor
"@unframework.dev/analyzer": minor
"@unframework.dev/target-qwik": minor
"@unframework.dev/diagnostics": minor
---

Accept `closedby` on a `<dialog>`, and a bound `playsinline`, now that the authoring types and the Vue target follow Vue 3.5.46.

Vue 3.5.46's element types declare `closedby` on `<dialog>`, so the vendored authoring types do too, and a static or bound `closedby` compiles on every target instead of reporting UF1002. Its values are `"any"`, `"closerequest"` and `"none"`, and a number bound to it is UF3018. Qwik's types don't declare it yet, so the Qwik target writes it as an object spread, `<dialog open {...{ closedby: closedBy }}>`, as it does for `<input list>`.

Vue 3.5.46 also renders `:playsinline="false"` as no attribute, as Svelte does, so `playsinline` joins `BINDABLE_BOOLEAN_ATTRIBUTES` and a bound `playsinline` compiles on every target instead of reporting UF1002. `hidden`, `itemscope` and the `shadowroot*` attributes stay unbindable.

ADR-0132 records both. UF1002's description no longer names `closedby`.
