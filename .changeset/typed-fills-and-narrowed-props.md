---
"@unframework.dev/target-qwik": patch
"@unframework.dev/target-solid": patch
"@unframework.dev/target-solid2": patch
---

Keep two outputs typed in an app that type-checks as it builds. On Qwik, a fill whose content is a condition with a slot of its own in a branch, `{{ empty: () => <>{searching ? <p>None</p> : (slots.empty?.() ?? emptyLabel)}</> }}`, lost its fragment and returned the promise the slot's call gives, so the output failed the type check with `TS2322`. Now it keeps the fragment, whichever branch holds the call. On Solid, a component in a branch read what the branch's test narrowed as if nothing had, so `{href === undefined ? <Button /> : <Link href={pageHref(href)} />}` printed `pageHref(props.href)` and failed with `TS2345`. Now a component's props, a `<component is>`'s, their listeners and what fills their slots read the narrowed value through the branch's accessor, `pageHref(narrowed().href)`, as an element's attributes already did.
