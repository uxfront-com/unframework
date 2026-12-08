# ADR-0139: The preview's controls pane collapses, and an embed picks its side

- **Status:** Accepted
- **Date:** 2026-12-08
- **Plan:** §8.6, §9 M7; ADR-0088, ADR-0112, ADR-0113, ADR-0116, ADR-0138; amends ADR-0088 (the
  shell's controls panel) and ADR-0116 (`controls=true`, the layouts and the height)

## Context

The shell's controls panel (ADR-0088) is a fixed column on the right. A reader who wants the canvas
at its full width has no way to put the panel away, and the canvas loses 19rem to it.

An embed shows its controls below the example only (ADR-0116). A docs page with a wide column wants
them beside the example, as Storybook's controls sit beside a story, so the example and its
controls fit in one view. Below the example, a long list of controls takes half the iframe, and a
reader scrolls the panel to reach the fields that matter.

A changed control could go back only through its group's **Reset** or **Reset all** (ADR-0113,
ADR-0138). Both put back more than the one field the reader meant.

## Decision

- **A side on the URL.** `controls` takes `true`, `right`, `left` or `bottom`. `true` is `right`,
  so an embed that ADR-0116 described changes layout and keeps working. `bottom` is ADR-0116's
  layout. `embed.html` forwards the value as given, and both pages check it with the same
  function. There's no `top`: a panel above the example pushes the example out of the first view.
- **A side panel.** It's 288px wide and as tall as the iframe, and it scrolls apart from the
  example. `left` mirrors `right`. In a frame narrower than 640px, a side stacks below the example
  as `bottom` does, since a 288px column would leave the example too little room.
- **The panel collapses.** One button in the panel's heading, at the panel's outer edge, named
  "Controls", with `aria-expanded` and `aria-controls` naming the panel's body. Collapsed, the body
  is `hidden`. On a side, the panel becomes a 36px rail that keeps the button and a count of the
  changed controls. Below the example, it keeps its heading. There's no keyboard shortcut.
- **`collapsed=true` starts it collapsed.** It takes effect only with `controls`, and without it the
  embed shows a message that says so, as an unknown value does. An embed stores nothing, so each
  load starts from its URL.
- **The shell remembers.** It keeps the panel's state in `localStorage`, under
  `unframework-preview-controls`, and reads it in the page's head, before the first paint, as it
  does the theme. In a narrow window, where the panel stacks below the canvas, it collapses to its
  heading.
- **The height with a side panel.** With `resize=true`, the embed reports the example's height or
  the panel's, whichever is taller, and counts the panel for at most 420px. A longer panel
  scrolls. Below the example, the height is ADR-0116's. A collapsed panel counts its heading below
  the example, and nothing on a side.
- **A field resets alone.** The dot that marks a changed control is a button, "Reset `<prop>`",
  whose tooltip names the value it puts back, like "Reset to quiet" or "Reset to Unset". It moves
  focus to the field.

```html
<iframe
	src="…/embed.html?example=examples/Card&target=vue&controls=left&collapsed=true"
	title="Card, in Vue"
></iframe>
```

## Consequences

**Positive:**

- A docs page shows the example and its controls side by side, and a reader can put the controls
  away in the shell and in an embed.
- A reader puts back one field without losing the others.
- Every URL ADR-0116 accepted still works, with `controls=true` now on the right.

**Negative:**

- An embed with `controls=true` that a page sized for the panel below now shows it on the right.
  A page that wants the old layout adds `controls=bottom`.
- A side panel with `resize=true` scrolls once it's taller than 420px, so a host can't show every
  control at once in that layout. `controls=bottom` still reports the whole panel.

## Alternatives considered

- **Keep `controls=true` below the example.** It keeps the old layout for existing embeds, and it
  makes the default the layout that fits a wide column worst. The plan's embed is new, and the
  side layout is the one a docs page asks for.
- **A `top` side.** It pushes the example below the first view, which is what an embed shows.
- **Report the side panel's whole height.** A panel of 14 controls would grow the iframe past the
  example many times over. The 420px limit keeps the example the main thing on the page.
- **Store an embed's state.** Every embed on a site would share one key, and a host page's choice
  in the URL would lose to a reader's earlier click.
