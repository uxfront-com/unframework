---
"@unframework.dev/target-react": minor
"@unframework.dev/analyzer": minor
"@unframework.dev/ir": minor
---

Pass a consumer's `change` listener through to a component whose element is a checkbox or a radio on React: the parent adds it natively through a `ref` callback, so it runs as the DOM's `change`. `ComponentApi` gets `refFallthrough`, set where a ref on the component holds the element what falls through lands on.
