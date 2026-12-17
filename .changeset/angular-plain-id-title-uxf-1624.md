---
"@unframework.dev/target-angular": patch
---

Keep a plain `id` or `title` off a compiled component's host element on Angular, where the component declares that prop or model. Writing `id="filters"` on `<uf-panel>` left the `id` on the host as well as on the element the component renders, so a button's `popovertarget="filters"` found the host and opened nothing, and a plain `title` applied to the whole component. Now only the component gets the value, in the browser and in the server's markup, so you no longer need `[id]="'filters'"`. A component that doesn't declare the prop keeps a plain one on its host, as before. A selector that finds a host by its `id` or `title`, like `uf-panel[title]`, stops matching.
