---
"@unframework.dev/visual": minor
---

Add the `@controls` tag to an example's doc comment, so a preview control can start at the value the example sets. Before, a prop that every instance of a component set got no control, and the panel listed it under "Set by the example", so a playground that had to open on a value other than the component's default couldn't switch that prop. Now `@controls Button.variant` gives that prop a control that opens on the example's value, reaches every instance and resets to that value. The example still renders as written until someone changes the control, so `unframework visual`, your tests and an embed with no controls show what they showed before. A name that can't apply is reported as UF7012 by `unframework preview` and `unframework preview build`, in the `diagnostics` of `startPreview` and `buildPreview`, and that prop stays as it is without the tag.
