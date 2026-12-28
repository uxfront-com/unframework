---
"@uxfront/unframework": minor
"@unframework.dev/compiler": minor
"@unframework.dev/visual": minor
---

Build several targets at once in `unframework preview build`, each in a process of its own. Before, the targets built one after another, so a preview of seven frameworks waited for each in turn. Now as many build at once as your machine has cores, and `--concurrency <n>` or `preview.concurrency` in `unframework.config.ts` sets another number. Every line a target prints starts with its name, like `[react]`, and when one fails, the build stops the others and the error names it. A build needs more memory this way, so lower the number if your machine runs out. With `1`, the targets build one after another as before, and their lines have no name in front. `buildPreview` takes `concurrency`, and `PreviewConfig` and `ResolvedPreviewConfig` have it too.
