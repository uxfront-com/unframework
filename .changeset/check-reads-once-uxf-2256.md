---
"@unframework.dev/testing": minor
---

Make `expect.element` read the page once, so a check that fails does it at once. Before, a failing `expect.element` retried for the project's 5-second `expect.poll.timeout`, and a `view.user` action on an element that wasn't there, or a click, hover or wheel on one that wasn't visible, waited 5 seconds too, on a page the view had already settled. Now `expect.element(locator)` finds its element and runs its matcher once, and the action fails straight away with an error that names the locator. `expect.element(locator, { timeout })` and `expect.poll` still wait. **Breaking:** a check that waits on work the framework doesn't know of, like a real timer or a request, now fails unless it names its wait, so write `expect.element(locator, { timeout: 5000 })` there, or use `expect.poll`.
