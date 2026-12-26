---
"@unframework.dev/testing": patch
---

Close each target's browser as soon as its tests are done, so `unframework test` and `unframework visual` hold less memory. Before, Vitest kept a Chromium open for every target until the whole run ended. A run of four Inkline component families on seven targets now peaks at 4.2 GiB instead of 7.1 GiB, in about the same time. You change nothing in your project. A watch run and a headed browser stay open as before.
