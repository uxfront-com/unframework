---
"@unframework.dev/testing": patch
---

Make a run in Firefox or WebKit (`UF_BROWSER`) fail only for real differences. Before, such a run also failed for things only Chromium does: how an engine spells a style, a stale paint or a sideways scroll in a capture, the composition events of Playwright's `fill` in Firefox, a click on an `<option>` in WebKit, and a page crash in Firefox 159 while axe ran. Now the harness evens these out, and Chromium's runs stay as they were. What an engine can't do goes in the quarantine for that engine alone: a `QuarantineEntry` takes an optional `browser`, `"firefox"` or `"webkit"`. The parity matrix is now version 6, and its tests can name the quarantined assertion they stopped at in `stopped`, so run the tests again before you merge matrices from an earlier version.
