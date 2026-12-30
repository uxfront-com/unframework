# @unframework.dev/target-solid2

## 0.6.9

### Patch Changes

- d2a29c9: Keep a Solid branch's elements when a condition inside it only tests the value the branch narrowed. A branch like `{entry.kind === "gap" ? <span>…</span> : <PageButton page={entry.page} active={entry.page === current ? "true" : "false"} />}` compiled to a keyed `<Match>`, which Solid builds again for every new `entry` object, so a control people pressed lost its focus when its parent passed the list again. It did so for such a condition in an element's attribute, class or text, and since `@unframework.dev/target-solid` 0.7.6 in a component's props too. Now the branch is keyed only where an operand of a condition inside it reads a value that condition tests, as in `user.nick ? user.nick.trim() : "none"`, which TypeScript has to narrow. Every other branch reads the latest value through its accessor, `narrowed().entry.page === props.current`, and keeps its elements, their focus and their state. It changes no exported name.

## 0.6.8

### Patch Changes

- @unframework.dev/codegen@0.11.1

## 0.6.7

### Patch Changes

- dcb2fb8: Keep the elements of a scoped slot's fill on Solid when the child passes that call new props. Before, renaming one item of a list ran its fill again and replaced its elements, so a field in it lost its focus, text and caret, and a directive ran `unmounted` and `mounted`. Now the outputs pass a scoped slot's props as getters, and a compiled fill reads them through one parameter, `slotProps`, so its elements stay and a directive runs `updated`, as on the other targets. The slot's type stays the same, and a fill you write by hand keeps working: read `slotProps.item` in place of destructuring to keep its elements too. A condition on a negated slot, `{!slots.title ? null : <h2>…</h2>}`, also prints the slot's prop now, where the output named an undeclared `slots`.
- e7eb66f: Keep two outputs typed in an app that type-checks as it builds. On Qwik, a fill whose content is a condition with a slot of its own in a branch, `{{ empty: () => <>{searching ? <p>None</p> : (slots.empty?.() ?? emptyLabel)}</> }}`, lost its fragment and returned the promise the slot's call gives, so the output failed the type check with `TS2322`. Now it keeps the fragment, whichever branch holds the call. On Solid, a component in a branch read what the branch's test narrowed as if nothing had, so `{href === undefined ? <Button /> : <Link href={pageHref(href)} />}` printed `pageHref(props.href)` and failed with `TS2345`. Now a component's props, a `<component is>`'s, their listeners and what fills their slots read the narrowed value through the branch's accessor, `pageHref(narrowed().href)`, as an element's attributes already did.

## 0.6.6

### Patch Changes

- Updated dependencies [4d65fac]
  - @unframework.dev/codegen@0.11.0

## 0.6.5

### Patch Changes

- Updated dependencies [3a33bab]
  - @unframework.dev/codegen@0.10.0

## 0.6.4

### Patch Changes

- 2e00a20: Start a slider at its model when its `min`, `max` or `step` is bound. An `<input type="range">` with a `max` of 200 and a `v-model` of 150 showed 100 on Angular, on Solid 2 when the `max` came after the `v-model`, and on Solid and Qwik when the slider was also its component's root. The browser had fitted the value to its default bounds before the real ones arrived. Now the value is written after the bounds, so Solid, Solid 2 and Qwik may print a slider's `v-model` after them, and Angular binds the `NumberText` directive on every slider. `JsxDialect` in `@unframework.dev/codegen` gets an optional `writesInOrder`, which asks for that order.
- Updated dependencies [2e00a20]
  - @unframework.dev/codegen@0.9.1

## 0.6.3

### Patch Changes

- 0b68ede: Stop Solid 2's false warning about lost input when a listener writes a `v-model` back. A checkbox, a radio, a select or a text field showed the right state, and Solid's development build still logged `UNCOMMITTED_INPUT_OVERWRITTEN` when its own listener, a listener around it or the consumer of a `defineModel` refused or corrected the change. Now nothing is logged. Those controls write their first state once, and a helper keeps them in step: `modelText`, `selectOptions` or the new `modelChecked`. Every control on a `defineModel` uses one, so its output changes. A select also follows an option's text when that text is its value, and a multiple select on an array of numbers matches its options as Vue does. With `inheritAttrs: false`, a root control prints one `ref` for its helper and its consumer's, where it printed two.

## 0.6.2

### Patch Changes

- Updated dependencies [1805eb9]
- Updated dependencies [616ecda]
  - @unframework.dev/ir@0.10.0
  - @unframework.dev/codegen@0.9.0

## 0.6.1

### Patch Changes

- fd6bd83: Write a `v-model` before every listener of its event in three places where a listener still read the old value. On React, a `v-model_lazy` field with its own `onChange` was written as it lost focus, after the listener, and the write replaced what the listener had set. Now the field's `change` listener writes the model first, so it can trim or uppercase the value, and Enter commits the field. On React, a text field that is its component's root now writes in `onInput` in place of `onChange`, so a consumer's `onInput` reads the new value. On Solid 2, a consumer's `onChange` on a component whose root is a `v-model_lazy` field now runs after the write. React's output gets a new helper, `_unframework/useModelDraft.ts`, and `_unframework/useModelText.ts` also exports `looseToNumber` and takes React's `SyntheticEvent` in its `onChange`.
- e9f1bd3: Write a `v-model` before its control's own listeners of the same event, like `onChange` beside `v-model` on a checkbox. The output had the event prop twice, so Solid 1.9 ran the listener before the write or lost it, and Solid 2 never wrote the model. Now one handler writes the model, then runs the listener. Where the control has several listeners of the event, or a `once` one, its `ref` adds the write, then each of them. On Solid 2, a component's own native listeners that its root adds from the `ref`, like `onChange` with `onChangeOnce`, also run before its consumer's.
- 32b135d: Keep the text someone is typing in a Solid 2 field when another attribute of the field changes. A `v-model_lazy` field was emptied, `v-model_trim` and `v-model_number` fields lost a space or a decimal point, a date field couldn't be filled in by keyboard, and an email field put a space in the wrong place. Solid 2 writes a bound `value` again each time one of the element's attributes changes, so the output now writes the first value once and the `modelText` helper keeps the field in step with its model. Date, time, email and URL fields, and a field whose own `onInput` writes its model back, now compile to `modelText` too. Clearing a field from its own `onInput` no longer logs `UNCOMMITTED_INPUT_OVERWRITTEN`.
- Updated dependencies [9b01bce]
  - @unframework.dev/ir@0.9.0
  - @unframework.dev/codegen@0.8.0

## 0.6.0

### Minor Changes

- 316e9d3: Support testing and forwarding the default slot on Angular and Qwik, so `slots.default ? … : null` compiles and behaves the same on all seven targets. A default slot a component tests or forwards is now `tested` in the IR, and it's a template on Angular, `<ng-template uf<Component>Default>` read as `this.defaultTemplate()`, and the render prop `default$` on Qwik. Hand-written Angular and Qwik consumers of such a component pass the slot that way, since children passed as they are render nothing. The `default-slot-presence` cells are native, and their UF4001 errors are gone. Whether the default slot is filled is now read from what the consumer wrote: no children, only whitespace, `{null}`, `{undefined}`, `<></>` or a `default` member that returns one of these leaves it empty, and anything else fills it. Two compiled outputs change with that rule. On React, Solid and Solid2, a fill that renders nothing at run time, like a conditional, another slot's outlet or, on Solid and Solid2, a child component that renders nothing or an empty list, passed to a component that tests its default slot, now shows the filled branch. On Vue, React, Svelte, Solid and Solid2, `<X> </X>` no longer passes `" "` to any child. Astro now forwards the default slot into a child's named slot. `@unframework.dev/codegen` adds the `filledChildren` hook to `JsxDialect` and exports `jsxChildrenArray`.

### Patch Changes

- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/codegen@0.7.0
  - @unframework.dev/ir@0.8.0

## 0.5.1

### Patch Changes

- Updated dependencies [c729446]
- Updated dependencies [a241d54]
  - @unframework.dev/ir@0.7.0
  - @unframework.dev/codegen@0.6.1

## 0.5.0

### Minor Changes

- 650f63a: Spread the props' rest on one child component (ADR-0136). A component with `defineOptions({ inheritAttrs: false })` can write `<Control {...rest} />`, and a consumer's attributes, listeners and ref land on the child's fallthrough element, while its `class` and `style` stay on the root. The rest may also sit in a slot's fill the child renders once at most, for an element or a component.

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/codegen@0.6.0

## 0.4.1

### Patch Changes

- @unframework.dev/codegen@0.5.1

## 0.4.0

### Minor Changes

- 6bf7b6f: Pass a prop, a model or an event a root component declares on to that declaration, on every target. `<Primary tone="loud" v-model:value={state.value} onClick={(count) => …} />`, where `Primary`'s root is `Base` and `Base` declares all three, used to be UF1002. Now each reaches `Base`'s own declaration with `Base`'s types, through a chain of root components too.

  A prop or an event `Primary` sets on `Base` itself passes on as well: the consumer's prop wins, `undefined` included, and both listeners run, `Primary`'s own first. A model `Primary` binds on `Base` itself, and every name of a root component with type parameters, stay UF1002, each with a message that says why.

  The analyser adds what passes on to the component's API, after its own props, models and events, and records it in `ComponentApi.forwards` and `UfComponent.forwards`, which ADR-0130 describes. `ComponentApi.rootDeclarations` now holds only what stays UF1002, each `ApiRootDeclaration` with `through` and `reason`, and `ApiMember` takes a model's `default`. Codegen exports `requiredSetOn`.

  React, Solid and Qwik type and spread the names as before, and merge what the component sets itself. Svelte and Astro type the rest with `ComponentProps<typeof Base>`, and Svelte binds a model it passes on as `$bindable`. Angular declares an input, a model and an output for each name, typed through the root component's class. Vue passes them on natively, and its output doesn't change.

  In an author's editor, a component now takes any name beside the ones it types, through `UndeclaredAttributes`, which `@uxfront/unframework/jsx-runtime` exports: TypeScript can't see a component's root, so a passed-on prop would otherwise be a false error. A name nothing takes, like a misspelt prop, is no longer a type error there, and the compiler still reports it (UF3035, with "Did you mean…?").

  On Angular, a component that passes on a prop a component further down sets itself declares a reserved record input, `ufPassed`, which carries whether a consumer passed the prop at all. A hand-written Angular consumer never binds it, and `ufPassed` is now a reserved name on every Angular component (UF2003), as `ufAttributes` is.

### Patch Changes

- 5b03f5d: Read a value a conditional narrows through the branch's accessor where a slot's fallback reads it, on Solid and Solid 2. A fallback like `{user ? <b>{slots.default?.() ?? user.name}</b> : null}` used to read `props.user.name` inside `<Show when={props.user}>`, which fails the type check (TS18048), and now reads `user().name` from `<Show>`'s callback.
- Updated dependencies [5b03f5d]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [4d4b2c9]
- Updated dependencies [6bf7b6f]
- Updated dependencies [666284a]
- Updated dependencies [666284a]
- Updated dependencies [1d67ac9]
  - @unframework.dev/ir@0.5.0
  - @unframework.dev/codegen@0.5.0

## 0.3.0

### Minor Changes

- bde7690: Add `isDev`, for code that runs only in a development build. Import it from `@uxfront/unframework` and write `if (isDev) { … }` at the top of the setup or in client code, to warn a component's author without shipping the warning: `if (isDev) { if (!label) console.warn("IconButton has no accessible name."); }`. Each target writes its framework's own check, which a production build drops: `process.env.NODE_ENV !== "production"` on React, Vue and Svelte, `isDev` from `solid-js/web`, `@solidjs/web` or `@qwik.dev/core/build` on Solid, Solid 2 and Qwik, `ngDevMode` on Angular and `import.meta.env.DEV` on Astro. Any other read of `isDev` is the new error UF2040. A React, Vue or Svelte server reads `process.env.NODE_ENV` as it runs, so start a production server with `NODE_ENV=production`.

  `ToolchainContext` takes an optional `mode`, `"production"` or `"development"`, which Qwik's `frameworkEmit` reads.

- bde7690: Pass a consumer's attributes, listeners and ref through to a component whose root is a `<component is>` over tags, on whichever tag renders. An attribute that every tag takes, like `id`, `title`, `aria-*` or `data-*`, and a DOM listener now land on the element that renders, where they used to be UF1002: `<Button href="#docs" id="docs" aria-describedby="hint" onClick={track} />`. An attribute that only some tags take is still UF1002, as `disabled` is on `<component is={href ? "a" : "button"}>`, since `<a>` doesn't take it: declare it as a prop and set it on the `<component is>`. A `ref` on such a component holds the element that renders, typed as the union of the tags' elements: `useTemplateRef<HTMLAnchorElement | HTMLButtonElement>()`.

  `ComponentApi` has a new field, `refTags`, the tags a ref may hold. Each target writes the rest its own way, which ADR-0122 records.

  On Angular, an element with a static attribute holding `{{` is printed where Angular binds nothing, so a child whose root is one takes nothing that falls through. A parent that passes it an attribute, a listener, `class` or `style` now gets UF1002 on Angular, where the Angular output used to drop it.

- bde7690: Pass a consumer's attributes, listeners and ref through to a component's root on every target. An attribute or a DOM listener a component doesn't declare now lands on its root element, or passes on to its root component, where it used to be UF3035 or UF3036: `<SaveButton id="save" aria-describedby="hint" type="submit" onFocus={track} />`. The consumer's value wins over the root's own, and `class` and `style` merge as before. A `ref` on a component that doesn't call `defineExpose` holds its root element, typed as that element: `useTemplateRef<HTMLButtonElement>()`. To put what a consumer passes on another element, set `defineOptions({ inheritAttrs: false })` and spread the props' rest on it, `function Field({ label, ...rest }: FieldProps)` with `<input {...rest} />`.

  Each target writes it its own way, which ADR-0118 records. Two changes to what the outputs declare:

  - React's `<Name>Attributes` is now a type alias of the root element's props, without the component's own.
  - Angular reserves `ufAttributes`, `ufListeners` and `ufElement` as prop names (UF2003), since a component that takes fallthrough declares them. A hand-written Angular consumer passes an attribute in `[ufAttributes]`, since one written on the host stays on the host.

- 0932da7: Solid and Solid 2 share their helpers in `_unframework/` (ADR-0121). A component, a composable and a directive module import `cx`, `styleProperties`, `scopeAttributes`, `modelText`, `selectOptions`, `nextTick`, `queueHook`, `KeyedFor` and `Transition` from their modules, and Solid also imports `Teleport`. Solid 2 also shares `createState`, `enumeratedValue` and `clearedRef`. A module that holds JSX is a `.tsx` file.

  The watchers and their scheduler stay inline, as do `restAttributes`, `textCaret`, `toggle` and `selectedValues`. On Solid 2, `Teleport` stays inline, and so does the `createState` of a component with watchers, whose write queues their flush. A context without `helper` still gets every helper inline.

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [f29ccaa]
- Updated dependencies [487bad7]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/codegen@0.4.0

## 0.2.0

### Minor Changes

- 348db69: Let a `<component is>` over tags be a component's root that a parent styles. A parent's `class` and `style` now merge into whichever tag renders, as into a one-element root, and so does a styled parent's scope attribute. An attribute that only some of the tags take, like `href` on `is={href ? "a" : "button"}`, is accepted and renders only on those tags, where it used to be UF3006. So one component can render a link or a button with one styled root.

  `ComponentApi.root` has a new value, `"dynamic"`, with the tags in `ComponentApi.rootTags`. `ComponentApi.rootUnlisted` marks a `<component is>` root whose tags the API can't read, and `DynamicNode.only` lists the attributes only some tags take. Code that switches on every value of `ComponentApi.root` must handle `"dynamic"`. React also compiles a listener on a `<component is>` over tags, which failed to emit before.

### Patch Changes

- Updated dependencies [348db69]
  - @unframework.dev/ir@0.3.0
  - @unframework.dev/codegen@0.3.0

## 0.1.1

### Patch Changes

- @unframework.dev/codegen@0.2.1

## 0.1.0

### Minor Changes

- de1d9d0: Add `solid@2`, a target for Solid 2. A project opts in with `targets: ["solid@2"]`: `solid` and `solid@1` still mean Solid 1, and the default targets stay the seven. Its output, tree and package subpath are named `solid2`.

  A configuration, `compile()`, the bundler plugin and `unframework test`, `visual` and `preview` take a target's framework and major as well as its name, and a major that doesn't exist names `solid@2`. On Vite, the plugin tells Solid 1's plugin from Solid 2's by the `solid-js` the app installs. `build --package` writes a `./solid2` subpath compiled by Solid 2's compiler, and a package with both Solid targets takes either `solid-js` major as its peer.

  A project that installs both Solid majors keeps Solid 2 in a directory of its own and points `package.resolveFrom.solid2` at it.

### Patch Changes

- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
- Updated dependencies [de1d9d0]
  - @unframework.dev/codegen@0.2.0
  - @unframework.dev/ir@0.2.0
