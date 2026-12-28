# ADR-0183: A page reads a reference's index as it loads

- **Status:** Accepted
- **Date:** 2026-12-28
- **Plan:** §8.6, §9 M7; amends ADR-0180 (a page reads the index of a reference by URL each time it
  loads, where the build wrote it into the page) and ADR-0111 (a static frame also answers a page its
  project doesn't list, with examples as written)

## Context

ADR-0180 has the build read each reference's `preview.json` once and write the joined catalogue into
the page. So a reference that ships a new example doesn't show it until someone builds the composing
site again, and one that was down during the build stays out until then. Storybook's composition reads
each index in the browser, and people who come from it expect the same.

Three things stand in the way:

- **Origins.** A browser lets a page read a file on another origin only when that host sends a CORS
  header. ADR-0180 rejected reading the index in the browser for that reason.
- **Old files.** `frame.html`, `embed.html` and Astro's `renders/<n>.json` keep their names after a
  redeploy. A browser may reuse the old ones for as long as the host allows, so a fresh index would
  name an example that an old frame lacks, or show another example's render under its name.
- **Who may show a preview.** A static frame answers only the origins in `preview.shells`, since a
  string prop can reach raw HTML on the preview's origin (ADR-0111). So a URL alone shows nothing.

## Decision

- **The page fetches the index** of each reference by URL each time it loads, checks every field as
  the build does, and joins the entries in the config's order. The referenced host sends
  `Access-Control-Allow-Origin` with `preview.json`. A reference by path stays as it was.
- **The build still reads each index, as a check.** It warns about the same problems, with the same
  exit codes, and about a host that sends no such header (`BuiltPreview.warnings`). The page gets the
  reference's name and its URL as configured, never where a redirect led, but for a redirect that
  only turns `http:` into `https:`.
- **Every URL the page opens on a reference's host carries a `load` parameter,** new on each load.
  `embed.html` passes it on to its frame, and an Astro frame asks for each render with
  `cache: "no-cache"`.
- **A page the preview doesn't list sees its examples as written.** The page adds `view=examples` to
  the frame's URL. The frame then answers any origin, renders examples with no props, ignores any it's
  sent, and fails a component. Controls and components still need `preview.shells`.
- **The index gains `unlisted: "examples"`,** which says its frames do that. An added field doesn't
  raise the version. An index without it comes from 0.11.0. An unlisted page then says which origin to
  add, and no page opens that preview's Astro frame, since the old code in it may show another
  example's render.
- **What arrives adds to the page.** It never reloads a frame, moves the selection or the focus, or
  resets a field in use.
- **A failure is named, and the others show.** The page tells a host that's down from one that sends
  no header with a second request in `no-cors` mode.

## Consequences

**Positive:**

- A composed page shows what each reference has deployed now, with no build.
- A URL is enough to show another preview's examples.

**Negative:**

- Every referenced host on another origin has to send a header, where none did before. One that
  doesn't is named in a message, and doesn't show.
- With `*`, any page can read the preview's names, descriptions and prop types.
- The Astro frame of a preview built by 0.11.0 is left out until that preview is built again.
- Each load asks each host for its index and its frame pages again.
- An embed of a preview built by 0.11.0 can still open an old frame, since its `embed.html` doesn't
  pass `load` on.

## Alternatives considered

- **A small public page in each preview that posts its index to the parent.** No host would need a
  setting, but it's one more public page, and it differs from what Storybook asks for.
- **The build's index as a fallback.** It would show an old list, and hide that the reference has a
  problem.
- **A `_headers` file in each built preview.** Only some hosts read it, and only at the root of the
  site. It would also open every preview's index without its owner choosing to.
- **A token made from the index's content.** It misses a redeploy that changes a component and not
  the index.
- **Everything for any page, as Storybook allows.** A page could send a prop that runs code on the
  preview's origin.
