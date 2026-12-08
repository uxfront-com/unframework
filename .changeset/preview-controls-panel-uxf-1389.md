---
"@unframework.dev/visual": minor
---

Let the preview's controls panel collapse, and let an embed choose its side. A button in the panel's heading collapses it to a rail, and the shell keeps that state for the next visit. An embed's `controls` parameter now takes `right`, `left` or `bottom`, and `controls=true` puts the panel on the right where it used to sit below the example. `collapsed=true` starts an embed's panel collapsed. The dot on a changed control is now a button that resets that control alone. **Breaking:** an embed with `controls=true` now shows its controls on the right, so add `controls=bottom` to keep them below the example.
