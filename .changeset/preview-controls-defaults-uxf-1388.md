---
"@unframework.dev/ir": minor
"@unframework.dev/type-oracle": minor
"@unframework.dev/type-oracle-tsgo": minor
"@unframework.dev/analyzer": minor
"@unframework.dev/visual": minor
---

Show each prop's real default in the preview's controls. `unframework preview` used to give every optional prop a "Default" choice. Now a control starts at the prop's default from the destructured props: selected in a choice, and the placeholder of a text or number field. A prop with no default it can read offers "Unset", and a control at its default sends nothing. A `@group <Name>` tag in a prop's doc comment files its control under that group. `ApiMember` gains an optional prop's `default` and its `group`, `ShapeMember` gains the member's doc comment as `doc`, and `PropControl` gains `default` and `group`, with `controlKit().controlFields` to lay the fields out by group.
