---
"@uxfront/unframework": minor
---

Add a repair guide for each `UF` diagnostic code, installed with the package as `node_modules/@uxfront/unframework/dist/guides/<code>.md`. Before, an agent that hit a code had `unframework explain`, which says what the code means, and no steps to follow offline. Now each guide says what the compiler found, how to repair the code and which command confirms the repair. A code you can trigger in a component's source also gets a failing snippet and its repaired version, and both are compiled by our tests.
