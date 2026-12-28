# ADR-0180: A static preview shows other built previews

- **Status:** Accepted, amended by ADR-0183
- **Date:** 2026-12-27
- **Plan:** §8.6, §9 M7; ADR-0088, ADR-0110, ADR-0111, ADR-0112; amends ADR-0111 (a static frame also
  answers the origins its project lists) and ADR-0112 (an embed may lead to another preview's)

## Context

A design system that publishes a preview per target also publishes one with every target. Inkline
does, on each push. The full one repeats the work of the others, since `unframework preview build`
can only build from source.

The shell already takes each frame as a target and a URL, on any origin, as the dev servers need
(ADR-0088). Two things stand in the way of framing a preview that's already built:

- **What to list.** The shell's catalogue is read from the sources, which a built preview doesn't
  carry.
- **Who may drive a frame.** A static frame refuses a shell at any origin but its own (ADR-0111). A
  string prop can reach raw HTML or a link, so any page that could send props could run code on the
  site's origin.

## Decision

- **References.** `preview.references` in the config, or `--reference <name>=<url or path>` on
  `preview build`, names built previews to show beside the project's own. `--references-only` builds
  none of the project's targets. `--target` with no `--reference` leaves the config's out, so one
  config builds each source and then composes them.
- **An index.** Every built preview writes `preview.json`: `version`, `shells`, its `targets` with
  each one's frame page, and its `examples` and `components` as the shell gets them. It holds the
  preview's own only. `version` covers its shape and the messages between a shell and a frame. A
  reader refuses another version, and checks every field, since the file may come from another host.
- **The shell frames the referenced preview's own frame pages,** with the same messages. Entries are
  joined by key, and the first source gives an entry's title and controls. A frame whose preview
  lacks the selected entry says so.
- **By path, the build copies** each target to `<out>/references/<name>/<target>/`. Every frame then
  shares the shell's origin. A copied frame answers the origins the composing project's own
  `preview.shells` lists, and never the ones its source does.
- **By URL, the frames stay on their host.** The build fetches the index, and the referenced preview
  decides who may drive it: `preview.shells` in its config lists origins, each exact or with a
  leading `*.`. The list is written into each frame's page as data, so a site that copies a frame
  writes its own in place of the source's. A static frame answers a shell at its own origin or on
  that list, and still checks the window and the origin of every message. A bare `*` is refused. The
  default is none.
- **A failure is named, and the others show.** A path that can't be used stops the build, since the
  fix is on the same machine. A URL that can't be used is a warning and a message in the page. So is
  a frame that isn't ready within 30 seconds, and a `shells` list that leaves the page out.
- **`embed.html` keeps its contract.** For a reference by URL it goes to that preview's own
  `embed.html`, which is public, where a frame's URL is not.
- **Built previews only.** `unframework preview` serves every target live from source, so it refuses
  `--reference`.

## Consequences

**Positive:**

- A full preview is assembled from the ones CI already built, with no Vite build.
- A preview with no reference and no `shells` keeps its data as it was. It gains `preview.json`.

**Negative:**

- A page listed in `shells` can send any props to the components. A wildcard on a shared domain, like
  `https://*.workers.dev`, lets anyone in, and only the docs say so.
- A composed page lists what each index held when it was built. A new example in a reference needs a
  new build.
- A composed page can go live with a target missing, with a warning on stderr and in the page.
- References built from different commits can disagree on a control. The first wins.

## Alternatives considered

- **Reading each index in the browser, as Storybook's composition does.** It needs no rebuild, but
  every host would have to send a CORS header.
- **Fetching the static renders across origins.** Only Astro has them. The other targets render in
  the browser.
- **Framing the reference's `embed.html` in the shell.** It needs no `shells`, but it can't show a
  component, and each frame would have controls of its own.
- **Letting any origin drive a static frame.** ADR-0111 rules it out, for the reason above.
- **Skipping an own target that a reference has.** A reference that's down would then start a build
  nobody asked for.
