# ADR-0158: A settle runs frames on a clock the harness drives

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** §7.2 L7 to L13, §7.3, §7.6; P1; ADR-0050, ADR-0066, ADR-0092, ADR-0100; amends plan
  §7.6's "Settling" line (a capture's frames are the clock's, but for the cases below)

## Context

A settle waits for the fonts, the target's settle hook, the page's running animations (ADR-0100)
and two animation frames. A step settles until two rounds read the same DOM, and a click is three
inputs, each settled. Headless Chromium runs frames at 60 Hz, so each settle waits about 32 ms.

Measured on the shared Mac at `f017b249c`, the pages spent most of their time on that wait: 329 of
438 page-seconds in `hydrate:react`, and 273 of 582 in `browser:vue`. Chromium's own switches
(`--disable-frame-rate-limit --disable-gpu-vsync`) cut the wait only from 329 s to 270 s.

Nothing in a settle needs a real frame, but for three things Chromium delivers only on one:

- a wheel event, which Chromium dispatches on a frame;
- the entries of a `ResizeObserver` or an `IntersectionObserver`, delivered in a frame's
  rendering step;
- the pixels a screenshot reads, which the compositor paints on a frame.

## Decision

- **The clock.** The setup file replaces the page's `requestAnimationFrame` and
  `cancelAnimationFrame` once per page, before anything mounts (`installFrameClock`,
  `browser/frames.ts`). A request queues its callback. A settle runs the queue twice, each time
  in a `MessageChannel` task of its own, at once, and passes every callback one timestamp. The
  settle has computed the page's style by then, since `settleAnimations` reads the page's
  animations, so a transition a callback starts runs from it as in a real frame. A callback that a callback
  requests runs in the next one, as it would in the next frame. A callback's error is reported as
  a frame reports it, and the others still run.
- **Between settles, the browser's frames run the queue.** A request with none pending asks the
  browser for its next real frame, which runs the queue too. A page that waits on a frame outside a
  settle (a test's own loop, the setup's teardown) still gets one, and a component that requests a
  frame from every frame runs at the browser's rate, never in a loop that holds the page's CPU.
- **A cancel only removes from the queue.** Angular's scheduler cancels its frame once its timeout
  wins the race. Passed on to the browser, a handle that already ran could cancel the real frame
  the queue waits for, since the browser numbers its frames the same way.
- **Real frames stay** where only a real frame delivers what the page waits for:
  - a wheel input waits two real frames after its `ufInput`;
  - every settle waits two real frames, not the clock's, while the page holds a `ResizeObserver` or
    an `IntersectionObserver` that observes anything. The setup wraps both classes to count what
    each instance observes, until `unobserve` or `disconnect`;
  - a capture waits two real frames before L10's geometry and screenshot.
- **`UF_FRAMES`** sets the mode: `clock` by default, or `real`, which installs nothing and keeps
  the browser's frames everywhere. `resolveHarnessMode` reads it, refuses any other value, and the
  harness context carries it as `frames`. A context without it runs real frames.
- **The nightly runs `UF_FRAMES=real`** in every job (`nightly.yml`), so a difference the clock
  hides fails it within a day. `harness/nightly.unit.test.ts` holds it.
- The clock is the harness's, not a test's: `view.clock` (ADR-0050) still fakes only the intervals,
  and Vitest's waits keep their own timers.

## Consequences

**Positive:**

- `hydrate:react` took 13.0 s against 38.9 s, and a full local run 391 s against 432 s, with every
  test passing. The full run's parity matrix matched the same run on real frames in all 49,920
  cells.
- A settle's cost no longer depends on the display's frame rate.

**Negative:**

- A component that is right only because a real frame passed between two of its steps passes a
  pull request and fails the nightly, a day later.
- Where a component's frame runs differs from a browser: at the next settle or the next real frame,
  whichever comes first, not only on a real frame.
- A full local run gains less than one target does: once pages stop waiting, Vitest's one main
  process is the limit, which the process split of a later change addresses.

**Open:**

- Whether CI's Linux runners spend the same share of their time on frames.

## Evidence

- A first build ran the queue in a task as soon as anything requested a frame. A loop that
  requests a frame from every frame then ran 96,279 times in 200 ms, and a shard of the
  `L10-root-hidden` canary used 1,462 CPU-seconds where real frames use 305: on CI's 4-vCPU runners
  that shard reached the 10-minute job limit. Run by settles and real frames, the same shard used
  304 CPU-seconds and was caught.

## Alternatives considered

- **Chromium's switches** (`--disable-frame-rate-limit --disable-gpu-vsync`). They removed 18% of
  the wait, not most of it.
- **Fake every timer**, with Vitest's fake timers. Frameworks schedule with `MessageChannel`,
  microtasks and `setTimeout` (ADR-0050), and Vitest's own waits would stall.
