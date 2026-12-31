# ADR-0191: The nightly engines act as Chromium does, and what they can't do is quarantined for them alone

- **Status:** Accepted
- **Date:** 2026-12-31
- **Plan:** §7.2 (L7 to L10, L13), §7.4, §7.5, §7.6, §7.7, P2, R10; amends ADR-0066 (a difference is
  never a quarantine entry), ADR-0081 (rule 3b, and its open point), ADR-0060 (Angular's hosts in the
  ARIA snapshot) and ADR-0050 (which tests the scenario check excuses)

## Context

The nightly runs the corpus in Firefox and WebKit (ADR-0066), and both jobs failed every night. No
failure came from what the compiler emits. Most came from the harness, which relied on something only
Chromium does. The rest are things Firefox, or Playwright's build of it, can't do:

- Playwright's Firefox runs every listener of a key press before any microtask, so two listeners of
  one key never see the state between them.
- Firefox fires no `change` when a field's text is the one it last committed.
- Firefox has no `playsInline` property.

ADR-0066 said a difference never becomes a quarantine entry, since the quarantine judges the cells
that gate pull requests. ADR-0081 left open how to declare a difference that no harness fix removes.
With no way to declare one, the nightly could never pass, and a new failure looked like the old ones.

## Decision

**A quarantine entry may name one engine.** `browser: "firefox"` or `"webkit"` limits an entry to that
engine's runs. Without it, an entry applies in every engine, as before.

- Only a browser layer's entry may name an engine, and never Chromium: its failures are every pull
  request's. An entry for one engine can't sit beside an entry for every engine on the same cell.
- It is for what the engine can't do, and its reason names that limit. A difference the harness or a
  target causes is still an issue to fix. A quarantined cell must still fail, so an entry goes stale
  the night the engine changes.
- A test that fails a quarantined L8 stops there, and checks none of the scenarios after it. Its record
  names the entry's issue (`stopped`), and the scenario check excuses that test alone, on the target or
  on the reference. The matrix is version 6 for it.
- Firefox's job ends with `summary -- --browser-only`, as WebKit's does. So a stale entry, a missing
  cell and a scenario difference fail it too.

**The harness evens out the rest,** each in the engine that needs it:

- **Spellings.** Rule 3b gives each value Chromium's spelling, not only a property's name. Firefox and
  WebKit don't quote a font family of several words. Firefox writes an outline's color first. WebKit
  writes `-webkit-text-stroke` as its longhands, and `-webkit-line-clamp` as
  `line-clamp: N -webkit-legacy`. A value that differs still differs.
- **Paint.** Outside Chromium, a capture first moves the page to its origin until it stays there, waits
  until the page hovers what lies under the pointer, and repaints the whole page. Then L10 depends on
  the page alone, as `--disable-partial-raster` makes it in Chromium. The scroll is put back after.
  A capture that still differs says what was under the pointer. No tolerance changes.
- **Input.** Playwright's Firefox inserts a `fill` as an IME composition. The page never sees those
  events, and sees every other composition. In WebKit, Playwright finds no box for an `<option>`, so
  the mouse moves to the option's point in its `<select>`.
- **Focus.** After a click, Firefox draws no ring for a focus a script sets, until a key moves the
  focus. Spec files share a page (ADR-0092), so in Firefox the reset after each test presses Tab once.
- **Angular's hosts.** In Firefox, a host that holds a list box isn't set inline for the ARIA snapshot.
  The change of `display` makes Firefox draw the active option's ring on another option.
- **Settling.** Firefox and WebKit report an animation with no duration as finished but pending until
  their next frame, so the settle waits for that frame. Its limit stays 2 seconds.
- **Stacks.** A frame is read in V8's format and in Firefox's and WebKit's.
- **axe.** Firefox 159 crashes when a script reads `ariaLabelledByElements` after an ARIA snapshot. In
  that version alone, those properties are hidden while axe runs. It reads the ids instead, and runs
  every rule.

## Consequences

**Positive:**

- A green nightly means the corpus passes in all three engines, but for the cells an entry names. A red
  one means something new.
- What each engine can't do is listed with its reason, beside every other known failure.

**Negative:**

- An entry covers a whole cell. In Firefox, a new failure of another test in the same case, target and
  layer doesn't show. Chromium and WebKit still run those tests.
- A capture outside Chromium takes at least five more frames.

**Open:**

- Firefox 159's guard and its pattern go once Playwright ships a later Firefox.

## Alternatives considered

- **Skip the tests in that engine.** A skipped test can't say that its limit is gone.
- **A list of engine limits of its own.** One file per target holds every known failure (ADR-0057), and
  one field keeps it so.
- **An entry for one test.** It would hide less, but the run and the merged matrix judge every entry by
  cell, so it would change the whole quarantine for six cases.
- **Update Playwright for the crash.** It moves Chromium too, and every committed screenshot with it.
- **Turn off axe's `aria-dialog-name` in Firefox.** It drops a real check.
- **A fresh page for each spec file in Firefox.** ADR-0092 measured it at about twice the CPU time.
- **Pixel tolerance outside Chromium.** It would hide the next real difference (R10).
