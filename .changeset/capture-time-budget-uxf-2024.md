---
"@unframework.dev/testing": patch
---

Give a slow screenshot time to finish, so `unframework test` and `unframework visual` don't fail on a busy machine for a page that was only slow. Before, each screenshot and each accessibility snapshot had 5 seconds, and a slower one failed with an error like `locator.screenshot: Timeout 2944.85ms exceeded`. Now a whole capture gets up to 30 seconds, or half of the time its test has left if that's less, and so does each accessibility snapshot, in `view.expectParity` and in `toHaveAriaTree`. A page that never holds still fails as before, and the message now names the case and scenario.
