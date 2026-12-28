---
"@uxfront/unframework": minor
"@unframework.dev/visual": minor
"@unframework.dev/compiler": patch
---

Read the index of a preview you reference by URL each time the composed page loads. Before, `unframework preview build` wrote it into the page, so a new example in a reference didn't show until you built the composed page again. Now it shows on the next load, and a reference that was down during the build shows once it's up. The referenced host has to send `Access-Control-Allow-Origin` with `preview.json`, and the build warns when it doesn't. Any page can now show your preview's examples as written, and `preview.shells` is what lets a page set controls and show components. `PreviewIndex` gains an optional `unlisted`, and `buildPreview` also returns `warnings`. References by path work as before. **Breaking:** a reference on another origin no longer shows until its host sends that header for `preview.json`, so add it before you publish a page built with this version. The Astro frame of a reference built with 0.11.0 is left out until you build that preview again, since it could show another example.
