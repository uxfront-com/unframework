import { settleOutcome } from "@unframework.dev/testing/node";
import type { QuarantineEntry } from "@unframework.dev/testing/node";
import { describe, expect, it } from "vitest";

import { listCases } from "./cases.ts";
import { joinQuarantine, QUARANTINE, QUARANTINE_FILES, validateQuarantine } from "./quarantine.ts";
import { selectTargets } from "./targets.ts";

// A corpus of its own: the rules do not depend on which cases exist.
const known = { cases: ["basics/hello"], targets: ["react", "vue"] };
const entry: QuarantineEntry = {
	case: "basics/hello",
	target: "react",
	layer: "L7",
	reason: "React adds a wrapper element",
	issue: "https://github.com/uxfront-com/unframework/issues/1",
};

describe("the quarantine", () => {
	it("is valid against the corpus and the targets", () => {
		const corpus = { cases: listCases().map((info) => info.id), targets: selectTargets(undefined) };
		expect(validateQuarantine(QUARANTINE, corpus)).toEqual([]);
	});

	it("keeps one file per target, each holding only its own target's entries", () => {
		expect(Object.keys(QUARANTINE_FILES).toSorted()).toEqual(selectTargets(undefined).toSorted());
		for (const [target, entries] of Object.entries(QUARANTINE_FILES)) {
			expect(entries.filter((each) => each.target !== target)).toEqual([]);
		}
		expect(QUARANTINE).toEqual(Object.values(QUARANTINE_FILES).flat());
	});

	it("joins the targets' files, and refuses an entry filed under another target", () => {
		const vue = { ...entry, target: "vue" };
		expect(joinQuarantine({ react: [entry], vue: [vue] })).toEqual([entry, vue]);
		expect(() => joinQuarantine({ react: [entry], vue: [entry] })).toThrow(
			"basics/hello › react › L7 is in quarantine/vue.ts: move it to quarantine/react.ts.",
		);
	});

	it("accepts an entry for a live layer of a known case and target", () => {
		expect(validateQuarantine([entry], known)).toEqual([]);
		// M8 made L12 live, the last layer that was not (ADR-0095).
		expect(validateQuarantine([{ ...entry, layer: "L12" }], known)).toEqual([]);
	});

	it("rejects entries that could never fail, or never be followed up", () => {
		expect(
			validateQuarantine(
				[
					{ ...entry, case: "basics/missing" },
					{ ...entry, target: "lit" },
					{ ...entry, layer: "L99" as never },
					{ ...entry, reason: " ", issue: "" },
					entry,
				],
				known,
			),
		).toEqual([
			'basics/missing › react › L7: no case "basics/missing".',
			'basics/hello › lit › L7: no target "lit".',
			'basics/hello › react › L99: no layer "L99".',
			"basics/hello › react › L7: needs a reason.",
			"basics/hello › react › L7: needs an issue.",
			"basics/hello › react › L7: listed twice.",
		]);
	});

	it("takes one entry per browser for a cell, or one for every browser, never both (ADR-0191)", () => {
		const firefox: QuarantineEntry = { ...entry, browser: "firefox" };
		const webkit: QuarantineEntry = { ...entry, browser: "webkit" };
		expect(validateQuarantine([firefox, webkit], known)).toEqual([]);
		expect(validateQuarantine([firefox, firefox], known)).toEqual([
			"basics/hello › react › L7 in firefox: listed twice.",
		]);
		for (const both of [
			[entry, firefox],
			[firefox, entry],
		]) {
			expect(validateQuarantine(both, known)).toEqual([
				"basics/hello › react › L7 in firefox: another entry of the cell applies in every engine. Keep one of them.",
			]);
		}
	});

	it("keeps a quarantined failure from failing, and fails once it passes (the stale-entry rule)", () => {
		expect(settleOutcome({ status: "fail", message: "dom differs" }, entry)).toEqual({
			status: "quarantined",
			issue: entry.issue,
		});
		expect(settleOutcome({ status: "pass" }, entry)).toMatchObject({
			status: "fail",
			message: expect.stringMatching(/^stale quarantine entry: remove it\./),
		});
	});
});
