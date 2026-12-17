// The React quarantine (ADR-0057): React's known failures, each with its reason and issue. Only
// entries whose target is "react" belong here, so each target lane edits its own file.
import type { QuarantineEntry } from "@unframework.dev/testing/node";

const ANCESTOR_FIRST =
	"React runs an ancestor's listener before the field's `v-model` writes its model, so what the ancestor wrote back is lost and the model itself holds the person's input.";

/** The layers that see the model an ancestor's listener failed to write back. */
export const QUARANTINE: ReadonlyArray<QuarantineEntry> = (
	["L7", "L8", "L9", "L10", "L12"] as const
).map((layer) => ({
	case: "models/write-back-ancestor",
	target: "react",
	layer,
	reason: ANCESTOR_FIRST,
	issue: "UXF-1602",
}));
