---
"@unframework.dev/ir": minor
"@unframework.dev/analyzer": minor
"@unframework.dev/codegen": minor
"@unframework.dev/target-angular": minor
"@uxfront/unframework": patch
---

Let context reach content passed through a wrapper on Angular. A component that renders a provider and passes its own slot into it, like `<Provider>{{ default: () => slots.default?.() }}</Provider>`, gave the content its consumer passed the `inject` fallback on Angular, with no warning, while the other six targets read the provider's value. Now that content reads the provider the wrapper renders, in the browser and in the server's markup, through a forward, an element around the slot, a named slot and a wrapper of a wrapper, and the nearest provider wins. Every consumer template on Angular now renders with its outlet's injector, `[ngTemplateOutletInjector]="'outlet'"`. The IR adds `ComponentApi.provides`, set where a component calls `provide`, and `wrapped` on `ApiSlot` and `SlotDeclaration`, set on a slot a component renders inside a fill of such a child. The other six targets' output doesn't change. **Breaking:** on Angular, the default slot of a component that renders it inside a provider is now a template, so a hand-written Angular consumer passes `<ng-template uf<Component>Default>` around its content in place of plain children, which now render nothing.
