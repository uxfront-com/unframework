// The Solid 2 quarantine (ADR-0057, ADR-0102): Solid 2's known failures, each with its reason and
// issue. Only entries whose target is "solid2" belong here, so each target lane edits its own file.
import type { QuarantineEntry } from "@unframework.dev/testing/node";

/** The cases whose control shows its model, with a false warning in the console (UXF-1600). */
const FALSE_WARNINGS: ReadonlyArray<QuarantineEntry> = (
	[
		["models/listener-around", ["L13"]],
		["models/write-back-ancestor", ["L12", "L13"]],
		["models/write-back-choice", ["L12", "L13"]],
	] as const
).flatMap(([name, layers]) =>
	layers.map((layer) => ({
		case: name,
		target: "solid2",
		layer,
		reason:
			"The control shows the model a listener wrote back, and Solid 2's development build still warns that the person's input was lost.",
		issue: "UXF-1600",
	})),
);

export const QUARANTINE: ReadonlyArray<QuarantineEntry> = [
	{
		case: "directives/fill-props",
		target: "solid2",
		layer: "L8",
		reason:
			"As on Solid 1: Solid 2 calls a scoped slot inside the row's JSX, so a new props object for one row runs the fill again and replaces its element: the element is a new one, and its directive runs `unmounted` and `mounted` where every other target keeps the element and runs `updated`.",
		issue: "UXF-827",
	},
	{
		case: "directives/fill-props",
		target: "solid2",
		layer: "L12",
		reason:
			"As L8: Solid 2 calls a scoped slot inside the row's JSX, so a new props object for one row runs the fill again and replaces its element: the element is a new one, and its directive runs `unmounted` and `mounted` where every other target keeps the element and runs `updated`.",
		issue: "UXF-827",
	},
	...FALSE_WARNINGS,
];
