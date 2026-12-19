// `UF_FRAMES=real`, which the nightly runs (ADR-0158): the page keeps the browser's own frames, and
// so does a harness context that names no frame mode.
import { expect, it } from "vitest";

import { frameClockInstalled, installFrames, realFrames } from "../src/browser/frames.ts";

it("keeps the browser's own frames where the run's frame mode is real or absent", async () => {
	const native = requestAnimationFrame;
	installFrames("real");
	installFrames(undefined);
	expect(frameClockInstalled()).toBe(false);
	expect(requestAnimationFrame).toBe(native);
	// A screenshot's and a wheel input's extra wait returns at once: the settle waited real frames.
	const before = Number(document.timeline.currentTime);
	await realFrames();
	expect(Number(document.timeline.currentTime)).toBe(before);
});
