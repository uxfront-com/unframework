// The controls panel's segment rule (UXF-1140), in Node: `controlKit()` touches no DOM until a
// builder runs. An optional boolean or a union is a row of segments when its choices, Unset
// counted where the control offers it (ADR-0138), are at most 4 and add up to at most 24
// characters.
import { describe, expect, it } from "vitest";

import type { PropControl } from "../src/preview/controls.ts";
import { controlKit } from "../src/preview/panel.ts";

const { segmented } = controlKit();

const union = (options: Array<string>, optional = true, fallback?: string): PropControl => ({
	name: "choice",
	optional,
	kind: "select",
	options,
	initial: fallback ?? options[0]!,
	...(fallback !== undefined && { default: fallback }),
});

describe("segmented", () => {
	it("takes an optional boolean, and leaves a required one a checkbox", () => {
		expect(segmented({ name: "on", optional: true, kind: "boolean", initial: false })).toBe(true);
		expect(segmented({ name: "on", optional: false, kind: "boolean", initial: false })).toBe(false);
	});

	it("takes a union of at most 4 choices, Unset counted where it shows", () => {
		expect(segmented(union(["sm", "md", "lg"]))).toBe(true);
		expect(segmented(union(["xs", "sm", "md", "lg"]))).toBe(false);
		// A required union, or one with a default, has no Unset.
		expect(segmented(union(["xs", "sm", "md", "lg"], false))).toBe(true);
		expect(segmented(union(["xs", "sm", "md", "lg"], true, "md"))).toBe(true);
	});

	it("takes choices of at most 24 characters together", () => {
		// "Unset" + "primary" + "secondaryxx": 23.
		expect(segmented(union(["primary", "secondaryxx"]))).toBe(true);
		// "Unset" + "primary" + "secondariesxx": 25.
		expect(segmented(union(["primary", "secondariesxx"]))).toBe(false);
		// 24 without an Unset.
		expect(segmented(union(["abcdefgh", "ijklmnop", "qrstuvwx"], false))).toBe(true);
		expect(segmented(union(["abcdefgh", "ijklmnop", "qrstuvwx"], true, "ijklmnop"))).toBe(true);
	});

	it("never takes a string or a number", () => {
		expect(segmented({ name: "label", optional: true, kind: "string", initial: "" })).toBe(false);
		expect(segmented({ name: "size", optional: true, kind: "number", initial: 0 })).toBe(false);
	});
});
