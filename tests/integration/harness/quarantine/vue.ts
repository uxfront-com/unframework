// The Vue quarantine (ADR-0057): Vue's known failures, each with its reason and issue. Only
// entries whose target is "vue" belong here, so each target lane edits its own file.
import type { QuarantineEntry } from "@unframework.dev/testing/node";

/** The issue whose research measured each limit. */
const ISSUE = "UXF-2278";

/** Vue renders in a microtask, so it sees both writes of one key at once (ADR-0191). */
const KEYS =
	"Playwright's Firefox runs every key listener before any microtask, which a person's key press doesn't.";

/** Firefox's own behavior, on every target (ADR-0191). */
const CHANGE = "Firefox fires no `change` when a field's text equals the last text it committed.";

/**
 * What Firefox, or Playwright's build of it, can't do (ADR-0191). Every live layer is green on
 * Vue in Chromium and WebKit.
 */
export const QUARANTINE: ReadonlyArray<QuarantineEntry> = [
	{
		case: "models/lazy-and-root",
		target: "vue",
		layer: "L7",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/lazy-and-root",
		target: "vue",
		layer: "L8",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/lazy-and-root",
		target: "vue",
		layer: "L9",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/write-back",
		target: "vue",
		layer: "L7",
		browser: "firefox",
		reason: `${KEYS} ${CHANGE}`,
		issue: ISSUE,
	},
	{
		case: "models/write-back",
		target: "vue",
		layer: "L8",
		browser: "firefox",
		reason: `${KEYS} ${CHANGE}`,
		issue: ISSUE,
	},
	{
		case: "models/write-back",
		target: "vue",
		layer: "L9",
		browser: "firefox",
		reason: `${KEYS} ${CHANGE}`,
		issue: ISSUE,
	},
	{
		case: "models/write-back-ancestor",
		target: "vue",
		layer: "L7",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/write-back-ancestor",
		target: "vue",
		layer: "L8",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/write-back-ancestor",
		target: "vue",
		layer: "L9",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/write-back-choice",
		target: "vue",
		layer: "L7",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/write-back-choice",
		target: "vue",
		layer: "L8",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
	{
		case: "models/write-back-choice",
		target: "vue",
		layer: "L9",
		browser: "firefox",
		reason: KEYS,
		issue: ISSUE,
	},
];
