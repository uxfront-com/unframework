// The browser half of L10: snapshot geometry, mark the container for the font audit, and hand
// both to `ufVisualCapture`, which captures, compares and applies the write policy in Node. Both
// see each run of adjacent text nodes as one node (./text-runs.ts, ADR-0044).
import { recordArtifact } from "vitest";
import type { RunnerTestCase } from "vitest";
import { commands } from "vitest/browser";
import type { Locator } from "vitest/browser";

import "../commands.ts";
import type { CaptureRequest, CaptureResult, PixelTolerance } from "../visual-types.ts";
import { realFrames } from "./frames.ts";
import { captureGeometry } from "./geometry.ts";
import { withMergedTextRuns } from "./text-runs.ts";
import { timeBudget } from "./time-budget.ts";

let markers = 0;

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
	}
}
