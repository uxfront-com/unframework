# @unframework.dev/target-qwik

## 0.8.5

### Patch Changes

- @unframework.dev/codegen@0.11.1

## 0.8.4

### Patch Changes

- 62f0826: Type what falls through a generic root component on Qwik by every tag that component may render. Before, a component whose root is a generic component with a `<component is={ordered ? "ol" : "ul"}>` root took the attributes and the `ref` of an `<ol>` alone, so its output failed the type check with `TS2322` where it passes them on, and a Qwik app that type-checks as it builds couldn't build. Now its props type takes what both tags take, `Omit<PropsOf<"ol"> & PropsOf<"ul">, …>`, and its `ref` a signal of either element, for an imported root component, one in the same file and a chain of them.
- e7eb66f: Keep two outputs typed in an app that type-checks as it builds. On Qwik, a fill whose content is a condition with a slot of its own in a branch, `{{ empty: () => <>{searching ? <p>None</p> : (slots.empty?.() ?? emptyLabel)}</> }}`, lost its fragment and returned the promise the slot's call gives, so the output failed the type check with `TS2322`. Now it keeps the fragment, whichever branch holds the call. On Solid, a component in a branch read what the branch's test narrowed as if nothing had, so `{href === undefined ? <Button /> : <Link href={pageHref(href)} />}` printed `pageHref(props.href)` and failed with `TS2345`. Now a component's props, a `<component is>`'s, their listeners and what fills their slots read the narrowed value through the branch's accessor, `pageHref(narrowed().href)`, as an element's attributes already did.

## 0.8.3

### Patch Changes

- Updated dependencies [4d65fac]
  - @unframework.dev/codegen@0.11.0

## 0.8.2

### Patch Changes

- Updated dependencies [3a33bab]
  - @unframework.dev/codegen@0.10.0

## 0.8.1

### Patch Changes

- f19d74f: Run every listener of an element before the listeners around it on Qwik. A form's `onChange` heard a change before the consumer of the component inside it did, and before a field's own `onChange` where the field had a `v-model`. An element's listeners of one event now run in one `$` handler: the `v-model`'s write, the element's own listeners, then the consumer's. A consumer's `preventDefault()` now runs as Qwik dispatches the event, so it also works on the first event, before the component's code has loaded. The output imports two new helpers for this, `runListeners` and `syncListeners`, from `_unframework/runListeners`. A field whose `v-model` state is named `element` now writes its model too.
- bf20e49: Start a slider component at its model when its consumer passes `max`, `min` or `step`. With a `v-model` of 150 inside the component, `<Fader max={200} />` showed 100 on Solid, and on Qwik where the slider spreads `{...rest}` inside the root or renders in a list. The browser had fitted the value to its default bounds before the consumer's arrived. Now the slider's `value` prints after the spread of what the consumer passes, as `value={others.value ?? untrack(level)}` on Solid and `value={attributes.value ?? …}` on Qwik. A `value` that a native app passes still wins. One that is `null`, or on Qwik `undefined`, now shows the model instead of the middle of the range.
- 2e00a20: Start a slider at its model when its `min`, `max` or `step` is bound. An `<input type="range">` with a `max` of 200 and a `v-model` of 150 showed 100 on Angular, on Solid 2 when the `max` came after the `v-model`, and on Solid and Qwik when the slider was also its component's root. The browser had fitted the value to its default bounds before the real ones arrived. Now the value is written after the bounds, so Solid, Solid 2 and Qwik may print a slider's `v-model` after them, and Angular binds the `NumberText` directive on every slider. `JsxDialect` in `@unframework.dev/codegen` gets an optional `writesInOrder`, which asks for that order.
- Updated dependencies [2e00a20]
  - @unframework.dev/codegen@0.9.1

## 0.8.0

### Minor Changes

- 6c5ffd6: Stop passing a Qwik slot under a prop name that an app's Qwik build strips. Before, a parent filled a slot named `action` as `action$={() => …}`, and Qwik's Vite plugin turned that fill into a no-op in the app's client build, so it rendered nothing and its call threw `Code(Q14)`. Now the slot's prop is `actionSlot$`, in the component's `<Name>Slots` interface and in every fill. A slot whose own name starts with a stripped name, like `route`, `server` or `client`, is `slot<Slot>$`, like `slotRoute$`, and two slots that would share one prop are UF1002. Every other slot keeps `<slot>$`. **Breaking:** a Qwik consumer that passed `action$` to a compiled component passes `actionSlot$`.

## 0.7.2

### Patch Changes

- 616ecda: Show a control's model again on Angular and Qwik when other code writes it back to the value it had: a watcher, a listener on an element around the control, a component's consumer, or the own listener of a checkbox, a radio or a `<select>`. The control kept what the person entered, and the model said something else. Now it shows the model, as on Vue, and so does a component's `v-model:name`. Text that nothing writes back stays as typed. Only a component whose own code can write the model back gets new code. Angular's output gets `_unframework/injectShowModel.ts`, in place of `showModelText.ts`, and `injectShowChildModel.ts`. Qwik's gets `_unframework/showModel.ts` and `passModel.ts`. `@unframework.dev/codegen` exports `writeBacks`, which finds those models, and its type `AnyModelAttribute`.
- 79754ac: Keep a minus sign, a decimal point or an `e` typed over a number in an `<input type="number">` with a `v-model`. The field lost it on Angular and Qwik, so `-5` became `5`, `2e0` became `0` and, in Chromium on macOS, `1.5` became `5`, in the field and in the model. Now both hold the number that was typed, as on Vue. Angular's output binds `[ufNumberText]` in place of `[value]` on a number field, through a new directive, `_unframework/NumberText.ts`. In Qwik's output, `shown` of `_unframework/modelText.ts` returns `undefined` where the field is to keep text that reads as empty.
- a0d23e5: Keep the attributes, `class`, `style` and ref a consumer passes to a component whose root is a child it forwards its default slot into, as in `<Leaf class="tag">{slots.default?.()}</Leaf>`. The Qwik output used to drop them from both of the branches it prints for a filled and an empty forward, with no warning; now both branches take them, as the other targets already do.
- f017b24: Stop Qwik from freezing the page when a list, or a slot that its component renders more than once, prints a number field or a text field with a `v-model` modifier. Every copy wrote its element into one signal that the component reads, so it rendered forever. Now the page mounts and an edit to one field shows in the others, as on Vue, and the field being typed in keeps a half-typed `-`. The output of such a field imports a new shared helper, `_unframework/modelCopies.ts`. A field printed once compiles to the same output as before.
- Updated dependencies [1805eb9]
- Updated dependencies [616ecda]
  - @unframework.dev/ir@0.10.0
  - @unframework.dev/codegen@0.9.0

## 0.7.1

### Patch Changes

- f5f5215: Show the model again when a text field's own listener writes it back to the value it had, like a tag field that empties after each tag. The field kept the typed text on React (with `v-model_trim`, `v-model_number`, a number input, or a `v-model_lazy` field's `onBlur`), on Angular (every text field) and on Qwik (a `v-model_lazy` field committed with Enter). Now it shows what the listener left, as on Vue, and still keeps text that's half typed. In React's output, `onChange` and `onBlur` of `_unframework/useModelText.ts` return a function that the field's handler calls last. Angular's output gets a new helper, `_unframework/showModelText.ts`, and Qwik's `_unframework/modelText.ts` has a new `cast` method.
- 7354d65: Empty a text field when its `v-model` becomes `null` or `undefined`. The field kept the text the person had typed while the model held nothing, since Qwik removes the `value` attribute for either and leaves the field's text. The output now binds `value={currentNote ?? ""}` on an `<input>` or a `<textarea>` whose model may be `null` or `undefined`, so its server HTML has an empty `value` there. A field whose model can't be either compiles as before.
- Updated dependencies [9b01bce]
  - @unframework.dev/ir@0.9.0
  - @unframework.dev/codegen@0.8.0

## 0.7.0

### Minor Changes

- 316e9d3: Support testing and forwarding the default slot on Angular and Qwik, so `slots.default ? … : null` compiles and behaves the same on all seven targets. A default slot a component tests or forwards is now `tested` in the IR, and it's a template on Angular, `<ng-template uf<Component>Default>` read as `this.defaultTemplate()`, and the render prop `default$` on Qwik. Hand-written Angular and Qwik consumers of such a component pass the slot that way, since children passed as they are render nothing. The `default-slot-presence` cells are native, and their UF4001 errors are gone. Whether the default slot is filled is now read from what the consumer wrote: no children, only whitespace, `{null}`, `{undefined}`, `<></>` or a `default` member that returns one of these leaves it empty, and anything else fills it. Two compiled outputs change with that rule. On React, Solid and Solid2, a fill that renders nothing at run time, like a conditional, another slot's outlet or, on Solid and Solid2, a child component that renders nothing or an empty list, passed to a component that tests its default slot, now shows the filled branch. On Vue, React, Svelte, Solid and Solid2, `<X> </X>` no longer passes `" "` to any child. Astro now forwards the default slot into a child's named slot. `@unframework.dev/codegen` adds the `filledChildren` hook to `JsxDialect` and exports `jsxChildrenArray`.

### Patch Changes

- Updated dependencies [c5bfa1a]
- Updated dependencies [316e9d3]
  - @unframework.dev/codegen@0.7.0
  - @unframework.dev/ir@0.8.0

## 0.6.1

### Patch Changes

- e05f548: Keep Qwik's event loader in a built Qwik preview, so an example's handlers run. `@qwik.dev/core` leaves its loader off its `sideEffects` list, so a production build dropped the toolchain's import of it: a click changed nothing, and a form whose `onSubmit` calls `preventDefault()` submitted natively and reloaded the frame. The toolchain's Vite configuration now marks the loader as having side effects. The dev server and `unframework test` already kept it.
- Updated dependencies [c729446]
- Updated dependencies [a241d54]
  - @unframework.dev/ir@0.7.0
  - @unframework.dev/codegen@0.6.1

## 0.6.0

### Minor Changes

- 650f63a: Spread the props' rest on one child component (ADR-0136). A component with `defineOptions({ inheritAttrs: false })` can write `<Control {...rest} />`, and a consumer's attributes, listeners and ref land on the child's fallthrough element, while its `class` and `style` stay on the root. The rest may also sit in a slot's fill the child renders once at most, for an element or a component.

### Patch Changes

- Updated dependencies [650f63a]
  - @unframework.dev/ir@0.6.0
  - @unframework.dev/codegen@0.6.0

## 0.5.1

### Patch Changes

- e1066c6: Keep the READMEs that npm shows in the shared docs format. `@uxfront/unframework`'s uses American spelling, the targets' split their longest paragraphs in two, and `@unframework.dev/cli`'s writes each command's heading in code formatting. Every anchor and every fact stays the same.
- @unframework.dev/codegen@0.5.1

## 0.5.0

### Minor Changes

- 4d4b2c9: Render a default slot on Qwik in each place where a component renders it: in each row of a list, in two places at once like a header and a footer, in both branches of a `<Transition>` while one leaves, and inside a fill its child renders. Qwik's `<Slot />` projects a parent's content once, so it used to show the fill in one of those places only, and inside a child's fill it showed the child's content instead.

  The analyser now marks a slot the component renders inside a named or scoped fill of a child `inFill`, on `SlotDeclaration` and on `ApiSlot`, beside `repeated`, so a parent in another file reads it too. On Qwik, a `repeated` or `inFill` default slot is the render prop `default$`, as a scoped default slot is, and a parent fills it with `default$={() => …}`. A `<component is>` whose candidates take the default fill differently is one tag per candidate, each with only the fill it takes.

  Codegen's JSX dialect takes an optional `defaultFillAsProp` hook, which the Qwik dialect sets. ADR-0128 records it. The other six targets' outputs don't change.

  A hand-written Qwik consumer of a component whose default slot is `repeated` or `inFill` now passes its content as `default$`, since children passed as they are render nothing. A component that renders its default slot once, outside any fill a child renders, keeps `<Slot />`.

- 6bf7b6f: Pass a prop, a model or an event a root component declares on to that declaration, on every target. `<Primary tone="loud" v-model:value={state.value} onClick={(count) => …} />`, where `Primary`'s root is `Base` and `Base` declares all three, used to be UF1002. Now each reaches `Base`'s own declaration with `Base`'s types, through a chain of root components too.

  A prop or an event `Primary` sets on `Base` itself passes on as well: the consumer's prop wins, `undefined` included, and both listeners run, `Primary`'s own first. A model `Primary` binds on `Base` itself, and every name of a root component with type parameters, stay UF1002, each with a message that says why.

  The analyser adds what passes on to the component's API, after its own props, models and events, and records it in `ComponentApi.forwards` and `UfComponent.forwards`, which ADR-0130 describes. `ComponentApi.rootDeclarations` now holds only what stays UF1002, each `ApiRootDeclaration` with `through` and `reason`, and `ApiMember` takes a model's `default`. Codegen exports `requiredSetOn`.

  React, Solid and Qwik type and spread the names as before, and merge what the component sets itself. Svelte and Astro type the rest with `ComponentProps<typeof Base>`, and Svelte binds a model it passes on as `$bindable`. Angular declares an input, a model and an output for each name, typed through the root component's class. Vue passes them on natively, and its output doesn't change.

  In an author's editor, a component now takes any name beside the ones it types, through `UndeclaredAttributes`, which `@uxfront/unframework/jsx-runtime` exports: TypeScript can't see a component's root, so a passed-on prop would otherwise be a false error. A name nothing takes, like a misspelt prop, is no longer a type error there, and the compiler still reports it (UF3035, with "Did you mean…?").

  On Angular, a component that passes on a prop a component further down sets itself declares a reserved record input, `ufPassed`, which carries whether a consumer passed the prop at all. A hand-written Angular consumer never binds it, and `ufPassed` is now a reserved name on every Angular component (UF2003), as `ufAttributes` is.

- 1d67ac9: Accept `closedby` on a `<dialog>`, and a bound `playsinline`, now that the authoring types and the Vue target follow Vue 3.5.46.

  Vue 3.5.46's element types declare `closedby` on `<dialog>`, so the vendored authoring types do too, and a static or bound `closedby` compiles on every target instead of reporting UF1002. Its values are `"any"`, `"closerequest"` and `"none"`, and a number bound to it is UF3018. Qwik's types don't declare it yet, so the Qwik target writes it as an object spread, `<dialog open {...{ closedby: closedBy }}>`, as it does for `<input list>`.

  Vue 3.5.46 also renders `:playsinline="false"` as no attribute, as Svelte does, so `playsinline` joins `BINDABLE_BOOLEAN_ATTRIBUTES` and a bound `playsinline` compiles on every target instead of reporting UF1002. `hidden`, `itemscope` and the `shadowroot*` attributes stay unbindable.

  ADR-0132 records both. UF1002's description no longer names `closedby`.

### Patch Changes

- fbd7ba2: Keep the page responsive on Qwik when a conditional hides a default slot's fallback that reads a value. A fallback like `{user ? <b>{slots.default?.() ?? user.name}</b> : null}` used to freeze the tab once `user` changed, through a loop in Qwik's render scheduler, and now takes the values it reads as parameters, `<Slot>{((user) => user.name)(user)}</Slot>`, so it holds no signal.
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

## 0.4.0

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

- 3c69c42: Qwik's helpers now live once per output tree, in generated modules in `_unframework/`, which each output imports by a relative path (ADR-0121): `scopeAttributes`, `styleObject`, `nextTick`, `modelText`, `queueHook`, `teleport` and the transition set. A caller of `emit()` that passes `EmitContext.helper` must write the helper modules too. Without it, the helpers stay inline, as before.

### Patch Changes

- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [bde7690]
- Updated dependencies [f29ccaa]
- Updated dependencies [487bad7]
  - @unframework.dev/ir@0.4.0
  - @unframework.dev/codegen@0.4.0

## 0.3.0

### Minor Changes

- 348db69: Let a `<component is>` over tags be a component's root that a parent styles. A parent's `class` and `style` now merge into whichever tag renders, as into a one-element root, and so does a styled parent's scope attribute. An attribute that only some of the tags take, like `href` on `is={href ? "a" : "button"}`, is accepted and renders only on those tags, where it used to be UF3006. So one component can render a link or a button with one styled root.

  `ComponentApi.root` has a new value, `"dynamic"`, with the tags in `ComponentApi.rootTags`. `ComponentApi.rootUnlisted` marks a `<component is>` root whose tags the API can't read, and `DynamicNode.only` lists the attributes only some tags take. Code that switches on every value of `ComponentApi.root` must handle `"dynamic"`. React also compiles a listener on a `<component is>` over tags, which failed to emit before.

### Patch Changes

- Updated dependencies [348db69]
  - @unframework.dev/ir@0.3.0
  - @unframework.dev/codegen@0.3.0

## 0.2.1

### Patch Changes

- @unframework.dev/codegen@0.2.1

## 0.2.0

### Minor Changes

- de1d9d0: Add async setup: a component may be `async` and declare what it waits for as `const user = await loadUser(id)` at the top of its setup. The server renders what it loaded, a client mount renders once the setup resolves, and a hydrated page keeps the server's HTML while the setup runs again. Async components compile to all seven targets, and the JSX types accept one as a tag.

  An `await` that isn't the whole value of a top-level `const` is UF2038, and an `await` after another setup item, or one that reads more than props, module values and earlier awaits, is UF2039. An async component as a `<component is>` candidate is UF1002 for now.

  Two hosts do one thing each: a hand-written Vue parent wraps an async component in `<Suspense>`, and a Svelte app sets `compilerOptions.experimental.async` for the files that await. On Svelte, a `provide` that reads an awaited value is UF1002.

  `@unframework.dev/target-svelte`'s mount and hydrate adapters now make a prop's state without writing it, so a component mounted after an async one, in Svelte's async mode, no longer fails with `state_unsafe_mutation`.

  `@unframework.dev/testing`'s hydrate projects now give the focus back to the hydrated view after the client render they compare it with, so a component that focuses as it mounts keeps the focus.

- de1d9d0: Directives now work on each row a list renders, and in a scoped slot's fill, with a value that reads the row's item or the fill's props: `items.map((item) => <li key={item.id} v-tooltip={item.label}>…</li>)`. Each element runs its own hooks with its own value, on every target that runs directives. These two uses were UF1002 before.
- de1d9d0: Add directives, which package a behaviour an element takes, like a focus trap or a click outside. Declare one once with `defineDirective<T>({ mounted, updated, unmounted })` and apply it as `v-name={value}`. Its hooks run in the browser only, with a descendant's before its ancestor's, and `updated` runs only after a render that changes the value. Directives compile to all seven targets, and Astro renders the element without them.

  `.uf.ts` modules may now export directives beside their composables, and each compiles to one module per target. A directive outside the canonical form is UF2037, `v-name` with no directive of that name is UF3055, and a directive on a component or with a value built in place is UF3056.

- de1d9d0: Keep a keyed item's element while its list reorders, or replaces the item with another object of the same key, so the row keeps its typed text and state, and its focus where it keeps its place. A new capability, `keyed-identity`, declares it: native on React, Vue, Svelte, Angular and Qwik, emulated on Solid, whose list now goes through an inline `KeyedFor` that follows the source's `key`, and unsupported on Astro (UF4001, info), which renders a list once on the server.
- de1d9d0: Add `innerHTML={markup}` on an HTML element, which sets its content to a string of markup on all seven targets, where it was UF1002. Every use warns that the markup isn't escaped (UF3051, `raw-html`), and children beside it, a void element or a text-only element is UF3052 (`raw-html-content`). Angular passes the markup through an inline `TrustedHtmlPipe`, so its sanitiser doesn't drop attributes the other targets keep.
- de1d9d0: Add `<Teleport to>`, which mounts one element at the end of another part of the page once the component has mounted, like a dialog or a toast. It compiles to all seven targets, and Astro renders nothing for it. The server renders none of it, and it unmounts with its component. A bound or empty `to` is UF3053, and content other than one element is UF3054.

  React packages now peer on `react-dom`, whose `createPortal` a `<Teleport>` needs.

  `@unframework.dev/testing` now captures what a view appends to `<body>`: the DOM, ARIA, geometry, screenshot and axe checks cover it after the view's container, and the view's queries reach what it holds. A test that leaves an element in `<body>` once its views are unmounted now fails, naming the element.

- de1d9d0: Add `<Transition name appear>`, which runs Vue's enter and leave classes on an element as a condition shows or hides it, so a stylesheet animates it. Its child is one element, or one conditional of elements, and a leaving element stays in its place until its transition ends. Transitions compile to all seven targets, the server renders the settled child, and Astro renders the settled child only.

  A child that isn't one element or one conditional of elements is UF3057, and a bound or empty `name` or a bound `appear` is UF3058.

  `@unframework.dev/testing` now waits, as it settles a page before each capture, until no transition or animation runs, for at most 2 seconds. One still running then fails the test.

  On Svelte and Solid, a directive with only an `unmounted` hook no longer imports `untrack` or reads its value, which their linters reported.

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

## 0.1.3

### Patch Changes

- @unframework.dev/codegen@0.1.3

## 0.1.2

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/codegen@0.1.2
  - @unframework.dev/ir@0.1.1

## 0.1.1

### Patch Changes

- Updated dependencies [51da760]
  - @unframework.dev/codegen@0.1.1

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/codegen@0.1.0
  - @unframework.dev/ir@0.1.0
