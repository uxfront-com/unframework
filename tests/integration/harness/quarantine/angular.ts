// The Angular quarantine (ADR-0057): Angular's known failures, each with its reason and issue. Only
// entries whose target is "angular" belong here, so each target lane edits its own file.
import type { QuarantineEntry } from "@unframework.dev/testing/node";

/** The issue whose research measured each limit. */
const ISSUE = "UXF-2278";

/** Firefox's own behavior, on every target (ADR-0191). */
const CHANGE = "Firefox fires no `change` when a field's text equals the last text it committed.";

/** This target is right: it only differs from what Vue shows in Firefox (ADR-0191). */
const VUES_CAPTURE =
	"This target is right, and differs from Vue's capture, which is wrong: Playwright's Firefox runs every key listener before any microtask.";

/**
 * What Firefox, or Playwright's build of it, can't do (ADR-0191). Every live layer is green on
 * Angular in Chromium and WebKit.
 */
export const QUARANTINE: ReadonlyArray<QuarantineEntry> = [
	{
		case: "models/lazy-and-root",
		target: "angular",
		layer: "L10",
		browser: "firefox",
		reason: VUES_CAPTURE,
		issue: ISSUE,
	},
	{
		case: "models/write-back",
		target: "angular",
		layer: "L7",
		browser: "firefox",
		reason: CHANGE,
		issue: ISSUE,
	},
	{
		case: "models/write-back",
		target: "angular",
		layer: "L8",
		browser: "firefox",
		reason: CHANGE,
		issue: ISSUE,
	},
	{
		case: "models/write-back",
		target: "angular",
		layer: "L9",
		browser: "firefox",
		reason: CHANGE,
		issue: ISSUE,
	},
	{
		case: "models/write-back",
		target: "angular",
		layer: "L10",
		browser: "firefox",
		reason: `${CHANGE} ${VUES_CAPTURE}`,
		issue: ISSUE,
	},
	{
		case: "models/write-back-ancestor",
		target: "angular",
		layer: "L10",
		browser: "firefox",
		reason: VUES_CAPTURE,
		issue: ISSUE,
	},
	{
		case: "models/write-back-choice",
		target: "angular",
		layer: "L10",
		browser: "firefox",
		reason: VUES_CAPTURE,
		issue: ISSUE,
	},
];
