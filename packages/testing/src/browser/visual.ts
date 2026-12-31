// The browser half of L10: snapshot geometry, mark the container for the font audit, and hand
// both to `ufVisualCapture`, which captures, compares and applies the write policy in Node. Both
// see each run of adjacent text nodes as one node (./text-runs.ts, ADR-0044).
import { inject, recordArtifact } from "vitest";
import type { RunnerTestCase } from "vitest";
import { commands } from "vitest/browser";
import type { Locator } from "vitest/browser";

import "../commands.ts";
import type { HarnessContext } from "../harness.ts";
import type { CaptureRequest, CaptureResult, PixelTolerance } from "../visual-types.ts";
import { browserFrame, realFrames } from "./frames.ts";
import { captureGeometry } from "./geometry.ts";
import { withMergedTextRuns } from "./text-runs.ts";
import { timeBudget } from "./time-budget.ts";

let markers = 0;

/** How long a capture outside Chromium waits for the page to hold still, at its origin. */
const PAINT_WAIT_MS = 500;

/** How many frames in a row the page must hold still: WebKit scrolls a frame after a fill. */
const STILL_FRAMES = 3;

/**
 * Moves the page to its origin until it stays there, for a capture outside Chromium (ADR-0191):
 * WebKit scrolls a focused field back into view a frame later.
 */
export async function settlePaint(): Promise<void> {
	const deadline = performance.now() + PAINT_WAIT_MS;
	for (let still = 0; still < STILL_FRAMES && performance.now() < deadline;) {
		const scrolled = window.scrollX !== 0 || window.scrollY !== 0;
		if (scrolled) {
			window.scrollTo({ left: 0, top: 0, behavior: "instant" });
		}
		await browserFrame();
		still = scrolled ? 0 : still + 1;
	}
}

/** Sends a capture to Node: `ufVisualCapture` for a case, or another package's own command. */
export type CaptureCommand = (request: CaptureRequest) => Promise<CaptureResult>;

/**
 * Captures a settled container and compares it under the run's policy. `send` is the command
 * that locates and compares it: the corpus's `ufVisualCapture` by default, or the visual
 * runner's for an example (ADR-0087).
 */
export async function captureVisual(
	test: RunnerTestCase,
	input: {
		case: string;
		name: string;
		container: HTMLElement;
		locator: Locator;
		/** What the view teleported (ADR-0098), and the locator of each, in `body` order. */
		teleported?: ReadonlyArray<{ element: Element; locator: Locator }>;
		tolerance?: PixelTolerance;
	},
	send: CaptureCommand = (request) => commands.ufVisualCapture(request),
): Promise<CaptureResult> {
	// The screenshot keeps the browser's own frames under the frame clock (ADR-0159): the
	// compositor has painted the settled DOM before the capture.
	await realFrames();
	// Outside Chromium, a page a fill scrolled sideways was captured a few pixels apart from one
	// target to the next (ADR-0191).
	const engine = (inject("ufHarness") as HarnessContext | undefined)?.browser ?? "chromium";
	const scroll = { left: window.scrollX, top: window.scrollY, behavior: "instant" } as const;
	if (engine !== "chromium") {
		await settlePaint();
	}
	const marker = `${Date.now().toString(36)}-${(markers += 1)}`;
	const teleported = input.teleported ?? [];
	// The font audit reads every element that carries the marker, and what it holds.
	for (const element of [input.container, ...teleported.map(({ element }) => element)]) {
		element.setAttribute("data-uf-capture", marker);
	}
	try {
		// Geometry and pixels of the same merged tree; the tree is restored before anything else
		// runs (L11, the spec's assertions, a rerender).
		const result = await withMergedTextRuns(
			[input.container, ...teleported.map(({ element }) => element)],
			() =>
				send({
					element: input.locator.serialize(),
					...(teleported.length
						? { teleported: teleported.map(({ locator }) => locator.serialize()) }
						: {}),
					case: input.case,
					name: input.name,
					geometry: captureGeometry(
						input.container,
						teleported.map(({ element }) => element),
					),
					marker,
					timeBudget: timeBudget(test),
					...(input.tolerance ? { tolerance: input.tolerance } : {}),
				}),
		);
		if (!result.pass && result.attachments.length) {
			// The artifact shape toMatchScreenshot uses, so reporters and the UI show the images.
			await recordArtifact(test, {
				type: "internal:toMatchScreenshot",
				kind: "visual-regression",
				message: result.message,
				attachments: result.attachments,
			});
		}
		return result;
	} finally {
		for (const element of [input.container, ...teleported.map(({ element }) => element)]) {
			element.removeAttribute("data-uf-capture");
		}
		if (engine !== "chromium") {
			window.scrollTo(scroll);
		}
	}
}
