# ADR-0186: An example starts a control at its own value

- **Status:** Accepted
- **Date:** 2026-12-30
- **Plan:** §8.6, §9 M7; ADR-0087, ADR-0110, ADR-0111, ADR-0140; amends ADR-0113 (a prop that
  every instance sets can have a control, where the example asks for it, and that control is
  bound on an instance that sets the prop)

## Context

An example's controls leave alone what the example sets (ADR-0113). A prop that every instance
sets gets no control, and the panel lists it under "Set by the example". Every other control
starts at the component's default (ADR-0140).

That rules out a playground that has to open on another value. Inkline's Field Group playground
sets `orientation="responsive"`, since a row of its three controls is too tight on a phone, and
the component's default is `horizontal`. So nobody can switch `orientation` there. Dropping the
prop from the example gives a control, and it opens on `horizontal`.

Three things constrain a way out:

- **What an example shows must hold.** A colors example still shows its colors (ADR-0113), so the
  rule can't change for an example that didn't ask.
- **The example as written is the contract.** `unframework visual`, the tests, Astro's static
  render (ADR-0111) and an embed with no controls render it with no props.
- **The source language is fixed** (P3, ADR-0007), so the example can't mark a value in its JSX.

The doc comment on an example's default export already carries what the preview needs to know
about it (ADR-0110, ADR-0114, ADR-0137).

## Decision

- **An example asks with `@controls`.** The tag takes one or more `<Component>.<prop>` words,
  separated by whitespace, once in the doc comment. `<Component>` is the component's name, as its
  group's heading shows it.
- **A named prop is a live control that starts at the example's value.** It applies when every
  instance of that component sets the prop to the same literal, and the control can hold it: a
  string that isn't empty, a number, a boolean or an option of a union. The control is optional,
  and its `default` and `initial` are that literal, so the panel opens on it, counts it as
  unchanged and resets to it by the rules it has (ADR-0140). A required prop can be named.
- **The rewrite binds it with the value as its fallback.** Each instance keeps its text, and
  reads the control first: `tone="warn"` becomes `tone={ufPreview.ufControl1 ?? "warn"}`. Only text
  goes in, so every line keeps its number. With nothing sent, or `undefined` under the key, the
  example renders as written.
- **A prop the tag doesn't name is as ADR-0113 has it,** in the same example too.
- **A name that can't apply is UF7012 at the tag, and its prop is as it is without the tag:** a
  component the example doesn't render, or that two of its components share the name of, a prop
  with no control, an instance that leaves the prop unset or sets a value the control can't hold,
  or two instances with different values. The other names still apply. On an example the preview
  can't instrument (ADR-0113), every name is refused, since none can apply.
- **A malformed tag is UF7012 too, and names nothing:** an empty one, a word that isn't
  `<Component>.<prop>`, or a second `@controls`.
- **The rewrite reads the tag from the source it's given,** and decides with the rule the
  catalogue used. So an edit while the preview runs is followed: a new value is the new fallback,
  and a prop that no longer applies is left as written. The panel's controls stay the ones the
  preview started with, as ADR-0113 says.

The index a build publishes, `preview.json`, keeps its shape and its version: a control already
carries `default`.

The fixture's `Warnings` example names `Flag.tone`, and both of its flags set `tone="warn"`. As
each target's server compiles it:

<!-- prettier-ignore -->
```tsx
<Flag label="first" tone={ufPreview.ufControl1 ?? "warn"} size={ufPreview.ufControl2 ?? 3} on={true} />
```

## Consequences

**Positive:**

- A playground can open on the value it needs and still be switched, on every target.
- Only an example that asks changes. Every other panel, and every embed's height, stays as it is.
- With no control changed, the example renders as written, so no baseline and no static render
  moves.

**Negative:**

- Each playground that wants a switchable prop names it. Nothing is inferred.
- An example named after what it shows, like a vertical one, can be switched away from it once
  its author names that prop.
- The rewrite parses the example's doc comment on each call, beside the compile it already runs.
- The tag's name is close to the embed's `controls` parameter. One is a doc tag, and the other a
  URL parameter.

## Alternatives considered

- **Every prop that all instances set to one literal becomes a control, with no tag.** It needs
  no opt-in. It also changes the panel of almost every example, 594 of Inkline's 608, and lets a
  control undo what an example was written to show.
- **A starting value in the embed's URL.** The value leaves the example, so an embed with no
  controls and `unframework visual` render the component's default.
- **A marker on the control in the published index.** The rewrite would follow the groups alone.
  It changes the shape of `preview.json` for what the source already says.
- **New JSX syntax for a starting value.** P3 rules it out.
