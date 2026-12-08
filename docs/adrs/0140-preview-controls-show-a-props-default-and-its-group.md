# ADR-0140: Preview controls show a prop's default and its group

- **Status:** Accepted
- **Date:** 2026-12-08
- **Plan:** §8.6, §9 M7; ADR-0034, ADR-0055, ADR-0067, ADR-0088, ADR-0110, ADR-0113, ADR-0130;
  amends ADR-0055 (`ApiMember`), ADR-0088 and ADR-0113 (an optional prop's "(default)" choice)

## Context

The preview's controls (ADR-0088, ADR-0113) give every optional prop a "(default)" choice, shown as
"Default": the first segment, the list's first option, or the placeholder of a text or number field.
It leaves the prop out, so the component's own default applies. A boolean that defaults to `true`
reads "Default" in place of `true`, and a reader has to open the source to learn what the
component renders. Default is a concept, not a value.

The panel can't show the value: `ApiMember.default` is recorded for a model only (ADR-0055), and a
prop's default lives in the lowered IR (`Prop.default`), which the preview never reads. It reads
each component's API through the resolver.

The controls are grouped only by the component an example renders (ADR-0113). An author can't
group a component's own controls, like "Appearance" and "State".

## Decision

- **The API records a prop's default.** `ApiMember.default` also holds an optional prop's default
  from the destructured props, as written (`"info"`, `true`, `-1`). A required prop has none (UF2001
  reports one). A component that passes a prop on to its root component copies it (ADR-0130), but
  for a held prop: one the component sets on its root itself drops it, since its own expression
  decides the value, which no static default describes.
- **The API records a prop's group.** A `@group <Name>` tag in the doc comment of a member of the
  props type is `ApiMember.group`: the rest of the tag's line, trimmed. The first tag that names a
  group counts, an empty one is ignored, and other tags are ignored, as an example's are
  (ADR-0110). The type oracle gives each member's doc comment (`ShapeMember.doc`), so the tag works
  in a props type another file declares.
- **A control shows the default.** An optional control starts at the default where the preview
  reads it as a value of the control's kind: a `true` or `false`, a non-empty string literal, a
  decimal number with an optional `-`, or a value the union lists. A choice has it selected, and a
  text or number field shows it as its placeholder. It offers no other way back to the default.
- **Unset where there's none.** A prop with no default, or one the preview can't read, `undefined`
  and `""` included, offers "Unset": the first segment, the list's first option, or the placeholder.
  "Unset" leaves the prop out, so the component's own default applies.
- **A control at its default sends nothing,** however it got there: untouched, picked again or
  typed in. It counts as changed only when its value differs from the default, and Reset puts the
  default back. So an example with every control at its default still takes no props (ADR-0113),
  and a static Astro frame renders it (ADR-0111).
- **Groups are sections.** The panel shows the ungrouped controls first, then each group under its
  name, in the order of its first prop. On a component entry, the groups are the panel's sections.
  On an example, they sit inside each component's group, which stays the outer level. With no
  `@group`, the panel holds the same fields as before.

```ts
interface ChipProps {
  label: string;
  /** @group Appearance */
  tone?: "loud" | "quiet";
}

export default function Chip({ label, tone = "quiet" }: ChipProps) { … }
```

`tone` gets `loud` and `quiet` under "Appearance", with `quiet` selected, and no "Unset".

## Consequences

**Positive:**

- A reader sees what the component renders, on the component entry and on every example, without
  the source.
- A tag written once on the prop groups its control everywhere the component renders.
- Nothing a control sends changes at the default, so Astro's static frame and the rule that a
  control never overrides a prop the example sets (UXF-874) hold as before.

**Negative:**

- A default the preview can't read as a value, like a template literal or `1_000`, reads "Unset",
  even though the component has one. Choosing "Unset" still renders it.
- The API grows two optional fields, so the `ir.json` of a case whose child has a prop default
  changes. No target reads them, and no target's output changes.

## Alternatives considered

- **A field in the example file.** It applies to one example only, and a component entry has no
  example file. A tag on the prop is written once.
- **Keep "Default" and show the value beside it.** It keeps a choice that renders the same as
  another one, and the reader still reads a concept where a value belongs.
- **Read the default from the lowered IR.** The preview reads the API, which the resolver gives
  without compiling the component. Lowering every component for its defaults would cost a compile.
