---
"@uxfront/unframework": minor
"@unframework.dev/compiler": minor
"@unframework.dev/visual": minor
---

Add references to `unframework preview build`, so one preview can show others you've already built, with none of their targets built again. Before, a preview of every target had to build each one from source, even when CI had just built them one by one. Now you name built previews by URL or path in `preview.references`, or with `--reference <name>=<url or path>`, and `--references-only` writes the page alone. Every built preview publishes a `preview.json` index for this. A preview referenced by URL lists the origins that may show it in `preview.shells`, and answers only its own origin by default. `buildPreview` takes `references` and `referencesOnly` and also returns `references` and `unavailable`, `@unframework.dev/visual` exports the `PreviewIndex` and `UnavailableReference` types, and `@unframework.dev/compiler` exports `previewReferences` and the `PreviewConfig`, `PreviewReference` and `ResolvedPreviewConfig` types.
