// The shapes the browser and the `ufVisualCapture` command exchange (L10), and how L10 reads them.

/**
 * L10's skip reason for the reference with live pixels: its capture is the expectation the
 * followers compare against, so nothing was compared, and a pass would claim otherwise.
 */
export const LIVE_REFERENCE_SKIP = "live pixels: the reference's capture is this run's expectation";

/**
 * L10's skip on a follower whose reference project is in the run but never finished the case's
 * spec file (ADR-0091): there was nothing to compare with. The summary never accepts it, and
 * folds every such cell into one problem that names the reference project (`REFERENCE_NOT_RUN_SKIP`).
 */
export function referenceNotRunSkip(project: string): string {
	return `reference not run: ${project} did not finish this case's spec file in this run`;
}

/** Matches {@link referenceNotRunSkip}'s reason; group 1 is the reference project. */
export const REFERENCE_NOT_RUN_SKIP: RegExp =
	/^reference not run: (.+) did not finish this case's spec file in this run$/s;

/**
 * Why L10 skips the font audit outside Chromium (ADR-0066). The audit asks CDP which font drew
 * each glyph; Firefox and WebKit have no such protocol, and `document.fonts` only says a font
 * loaded, not that the text used it.
 */
export const FONT_AUDIT_SKIP = "CDP reports the font each glyph used, and only Chromium has CDP";

/**
 * The most one capture, or one accessibility snapshot, may take, in milliseconds: half of a
 * project's test limit. The page sends less when its test has less left (browser/time-budget.ts).
 */
export const TIME_BUDGET_MS = 30_000;

/** `[x, y, width, height]`, relative to the capture container. */
export type GeometryBox = [x: number, y: number, width: number, height: number];

/**
 * One element (its border box and computed styles), text node (one box per line fragment), or
 * `::before` or `::after` pseudo-element (its computed styles and `content`: the DOM gives it
 * no box).
 */
export interface GeometryNode {
	box?: GeometryBox | Array<GeometryBox>;
	style?: Record<string, string>;
}

/** The committed `__expected__/geometry.<name>.json`. */
export interface GeometrySnapshot {
	version: 1;
	nodes: Record<string, GeometryNode>;
}

/** A pixel tolerance; zero by default, and never without a reason. */
export interface PixelTolerance {
	maxDiffPixels: number;
	reason: string;
}

/** What the browser sends to `ufVisualCapture`. */
export interface CaptureRequest {
	/** The serialised locator of the capture container. */
	element: { selector: string; locator: string };
	/**
	 * The serialised locator of each element the view teleported (ADR-0098): the screenshot clips
	 * the union of their boxes and the container's.
	 */
	teleported?: ReadonlyArray<{ selector: string; locator: string }>;
	case: string;
	/** The scenario, such as `"initial"`. */
	name: string;
	/** Captured in the browser right before the command. */
	geometry: GeometrySnapshot;
	/** The marker attribute value on the container, which the font audit queries. */
	marker: string;
	/**
	 * Outside Chromium: what lay under the pointer and what the page hovered, which the message of
	 * a capture that differs adds, since a control's paint follows them (ADR-0191).
	 */
	pointer?: string;
	/**
	 * How long the capture may take, in milliseconds: every measurement and screenshot of it
	 * together. {@link TIME_BUDGET_MS} by default.
	 */
	timeBudget?: number;
	tolerance?: PixelTolerance;
}

/** How a capture ended. */
export type CaptureOutcome =
	| "matched"
	| "matched-within-tolerance"
	/** The reference with live pixels: its capture is the expectation, so there is nothing to compare. */
	| "published-reference"
	| "wrote-reference"
	/** Update mode outside the baseline environment: the committed baselines are not written. */
	| "refused-write"
	| "missing-artefact"
	| "missing-reference-capture"
	/**
	 * A follower whose reference project is in the run but did not finish the case's spec file:
	 * its browser connection closed, say, and Vitest dropped the rest of its queue (ADR-0091).
	 */
	| "reference-not-run"
	| "geometry-mismatch"
	| "pixel-mismatch"
	| "size-mismatch"
	| "font-fallback"
	| "unstable";

/** An image a failed capture leaves behind, in the shape Vitest's visual artifacts use. */
export interface CaptureAttachment {
	name: "reference" | "actual" | "diff";
	path: string;
	width: number;
	height: number;
}

/** One difference between two geometry snapshots, at an element path. */
export interface GeometryDelta {
	path: string;
	/** `box`, `(node)` for an element on one side only, or a computed style's name. */
	property: string;
	expected: unknown;
	actual: unknown;
}

/** What `ufVisualCapture` returns. */
export interface CaptureResult {
	pass: boolean;
	/** `check+baseline`, `update+live`, …: how the run treated this capture. */
	mode: string;
	role: "reference" | "follower";
	outcome: CaptureOutcome;
	message: string;
	diffPixels?: number;
	attachments: Array<CaptureAttachment>;
	/** `reference-not-run`: the reference's browser project, which did not finish the case. */
	referenceProject?: string;
	/** A failed comparison: the geometry and computed-style deltas, which may be none. */
	deltas?: Array<GeometryDelta>;
	/** Where the capture was written, when its location keeps every capture (ADR-0087). */
	capture?: string;
}
