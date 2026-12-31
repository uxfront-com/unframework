import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import type { LayerName, QuarantineEntry, UfLayerMeta } from "../src/layers.ts";
import { buildPartialMatrix, MATRIX_VERSION, stringifyMatrix } from "../src/node/matrix.ts";
import type { PartialMatrix, RunMode, Shard } from "../src/node/matrix.ts";
import { summarise, writeSummary } from "../src/node/summary.ts";
import type { SummaryExpectations } from "../src/node/summary.ts";
import { LIVE_REFERENCE_SKIP, referenceNotRunSkip } from "../src/visual-types.ts";

const expected: SummaryExpectations = {
	projects: ["compile", "browser:vue"],
	cases: ["basics/hello"],
	targets: ["vue"],
	liveLayers: ["L1", "L7"],
	notLiveReason: "not live in M1",
};

const check: RunMode = { update: false, pixels: "baseline", canary: null };

function run(
	name: string,
	project: string,
	records: Array<UfLayerMeta>,
	options: { at?: string; mode?: RunMode; quarantine?: Array<QuarantineEntry> } = {},
): PartialMatrix {
	return buildPartialMatrix({
		run: name,
		projects: [project],
		records: records.map((record) => ({ project, record })),
		finishedAt: options.at ?? "2026-10-01T10:00:00.000Z",
		mode: options.mode ?? check,
		filtered: null,
		shard: null,
		empty: [],
		quarantine: options.quarantine ?? [],
	});
}

/** A run of every project of `expected` (or of `projects`), filtered, sharded or neither. */
function everyProject(
	records: Array<{ project: string; record: UfLayerMeta }>,
	options: {
		at?: string;
		filtered?: string;
		shard?: Shard;
		projects?: Array<string>;
		empty?: Array<string>;
		quarantine?: Array<QuarantineEntry>;
	} = {},
): PartialMatrix {
	const { shard = null, filtered = null } = options;
	return buildPartialMatrix({
		run: [
			"all",
			...(shard ? [`shard-${shard.index}-of-${shard.count}`] : []),
			...(filtered ? ["filtered-abc"] : []),
		].join("+"),
		projects: options.projects ?? [...expected.projects],
		records,
		finishedAt: options.at ?? "2026-10-01T10:00:00.000Z",
		mode: check,
		filtered,
		shard,
		empty: options.empty ?? [],
		quarantine: options.quarantine ?? [],
	});
}

const hello = (layers: UfLayerMeta["layers"], target = "vue"): UfLayerMeta => ({
	case: "basics/hello",
	target,
	layers,
});
const nested = (layers: UfLayerMeta["layers"]): UfLayerMeta => ({
	case: "basics/nested",
	target: "vue",
	layers,
});
/** Passing records of each of `projects` on each case: L1 for compile, L7 for the others. */
const passing = (cases: ReadonlyArray<UfLayerMeta>, projects = expected.projects) =>
	cases.flatMap((record) =>
		projects.map((project) => ({
			project,
			record: {
				...record,
				layers: { [project === "compile" ? "L1" : "L7"]: { status: "pass" } } as const,
			},
		})),
	);
/** A run's shard, as `everyProject` takes it. */
const shard = (index: number, count: number) => ({ shard: { index, count } });

const compile = run("compile", "compile", [hello({ L1: { status: "pass" } })]);
const browser = run("browser-vue", "browser:vue", [hello({ L7: { status: "pass" } })]);

describe("summarise", () => {
	describe("a live layer one project alone records", () => {
		const withBench = {
			...expected,
			liveLayers: ["L1", "L15"] as Array<LayerName>,
			recordedOnlyBy: { L15: "bench" },
		};
		const ofRun = (
			projects: Array<string>,
			records: Array<{ project: string; record: UfLayerMeta }>,
			filtered: string | null = null,
		) =>
			buildPartialMatrix({
				run: projects.join("+"),
				projects,
				records,
				finishedAt: "2026-10-01T10:00:00.000Z",
				mode: check,
				filtered,
				shard: null,
				empty: [],
				quarantine: [],
			});
		const compile = { project: "compile", record: hello({ L1: { status: "pass" } }) };
		const bench = { project: "bench", record: hello({ L15: { status: "pass" } }) };

		it("is not in this run without that project, and never missing", () => {
			const result = summarise([ofRun(["compile", "browser:vue"], [compile])], withBench);
			expect(result.problems).toEqual([]);
			expect(result.matrix.cases["basics/hello"]?.vue?.L15).toBe("skip(not in this run)");
		});

		it("is what the project recorded with it", () => {
			const result = summarise(
				[ofRun(["compile", "browser:vue", "bench"], [compile, bench])],
				withBench,
			);
			expect(result.problems).toEqual([]);
			expect(result.matrix.cases["basics/hello"]?.vue?.L15).toBe("pass");
		});

		it("is missing where the project ran in full and recorded nothing, in a partial run too", () => {
			const result = summarise([ofRun(["bench"], [])], withBench);
			expect(result.complete).toBe(false);
			expect(result.problems).toContain("basics/hello › vue › L15: missing (no test recorded it).");
		});

		it("is not in this run where a filter narrowed the project", () => {
			const result = summarise([ofRun(["bench"], [], "tests named x")], withBench);
			expect(result.problems).toEqual([]);
			expect(result.matrix.cases["basics/hello"]?.vue?.L15).toBe("skip(not in this run)");
		});

		it("is missing without the project where every project must have reported", () => {
			const result = summarise([ofRun(["compile", "browser:vue"], [compile])], withBench, {
				requireComplete: true,
			});
			expect(result.problems).toContain("basics/hello › vue › L15: missing (no test recorded it).");
		});
	});

	it("merges partial runs and fills the layers that are not live", () => {
		const all = buildPartialMatrix({
			run: "all",
			projects: ["compile", "browser:vue"],
			records: [
				{ project: "compile", record: hello({ L1: { status: "pass" } }) },
				{ project: "browser:vue", record: hello({ L7: { status: "pass" } }) },
			],
			finishedAt: "2026-10-01T10:00:00.000Z",
			mode: check,
			filtered: null,
			shard: null,
			empty: [],
			quarantine: [],
		});
		const result = summarise([all], expected);
		expect(result.complete).toBe(true);
		expect(result.problems).toEqual([]);
		expect(result.matrix.cases["basics/hello"]?.vue).toEqual({
			L1: "pass",
			L2: "skip(not live in M1)",
			L3: "skip(not live in M1)",
			L4: "skip(not live in M1)",
			L5: "skip(not live in M1)",
			L6: "skip(not live in M1)",
			L7: "pass",
			L8: "skip(not live in M1)",
			L9: "skip(not live in M1)",
			L10: "skip(not live in M1)",
			L11: "skip(not live in M1)",
			L12: "skip(not live in M1)",
			L13: "skip(not live in M1)",
			L14: "skip(not live in M1)",
			L15: "skip(not live in M1)",
		});
		expect(result.markdown).toContain("Every project ran: every cell is checked.");
		expect(result.markdown).toContain("| vue | pass | pass |");
		expect(result.markdown).toContain("### No problems");
	});

	it("says when the records come from several runs, each project's from its last", () => {
		const { markdown, complete } = summarise([compile, browser], expected);
		expect(complete).toBe(true);
		expect(markdown).toContain(
			"Every project has records, from 2 runs: every cell is checked, each layer against the newest run that recorded it.",
		);
		expect(markdown).not.toContain("Every project ran");
	});

	it("says which runs it merged, and how they ran", () => {
		const update = run("browser-vue", "browser:vue", [hello({ L7: { status: "pass" } })], {
			at: "2026-10-01T11:00:00.000Z",
			mode: { update: true, pixels: "live", canary: null },
		});
		const { markdown, matrix } = summarise([update, compile], expected);
		expect(matrix.runs.map((info) => info.run)).toEqual(["compile", "browser-vue"]);
		expect(markdown).toContain(
			"- `compile` (check, baseline pixels), ended 2026-10-01T10:00:00.000Z: compile",
		);
		expect(markdown).toContain(
			"- `browser-vue` (update, live pixels), ended 2026-10-01T11:00:00.000Z",
		);
		expect(markdown).toContain("pass because it wrote them, not because it compared them");
	});

	it("reports missing live cells when every project ran", () => {
		const empty = run("browser-vue", "browser:vue", []);
		const result = summarise([compile, empty], expected);
		expect(result.problems).toEqual(["basics/hello › vue › L7: missing (no test recorded it)."]);
		expect(result.markdown).toContain("| vue | pass | **missing** |");
	});

	describe("a run that a filter narrowed (files, test names, a shard, --changed)", () => {
		const both = { ...expected, cases: ["basics/hello", "basics/nested"] };
		const filtered = everyProject(
			[
				{ project: "compile", record: hello({ L1: { status: "pass" } }) },
				{ project: "browser:vue", record: hello({ L7: { status: "pass" } }) },
			],
			{ filtered: "files matching cases/basics/hello", at: "2026-10-01T11:00:00.000Z" },
		);

		it("is partial: the cells it filtered out are not missing, and it says why", () => {
			const result = summarise([filtered], both);
			expect(result.complete).toBe(false);
			expect(result.problems).toEqual([]);
			expect(result.markdown).toContain(
				"Partial run: every project ran only in part (files matching cases/basics/hello), so missing cells and stale quarantine entries are not checked.",
			);
			expect(result.markdown).not.toContain("every cell is checked");
		});

		it("names the projects only it covered, when others ran in full", () => {
			const browserOnly: PartialMatrix = {
				...filtered,
				projects: ["browser:vue"],
				byProject: { "browser:vue": filtered.byProject["browser:vue"]! },
			};
			const { markdown, complete } = summarise([compile, browserOnly], both);
			expect(complete).toBe(false);
			expect(markdown).toContain(
				"Partial run: 1 project(s) ran only in part (files matching cases/basics/hello: browser:vue)",
			);
		});

		it("decides no quarantine entry stale from the records it has", () => {
			const entry: QuarantineEntry = {
				case: "basics/hello",
				target: "vue",
				layer: "L7",
				reason: "known",
				issue: "#3",
			};
			const result = summarise([{ ...filtered, quarantine: [entry] }], both);
			expect(result.problems).toEqual([]);
			expect(result.matrix.cases["basics/hello"]?.vue?.L7).toBe("pass");
		});

		it("fails where every project must run all its tests (CI)", () => {
			const result = summarise([filtered], both, { requireComplete: true });
			expect(result.problems).toEqual([
				"compile: only filtered runs ran it (files matching cases/basics/hello), so not every cell is checked.",
				"browser:vue: only filtered runs ran it (files matching cases/basics/hello), so not every cell is checked.",
				"basics/nested › vue › L1: missing (no test recorded it).",
				"basics/nested › vue › L7: missing (no test recorded it).",
			]);
		});

		it("refines a full run: every cell is still checked", () => {
			const full = everyProject([
				{ project: "compile", record: hello({ L1: { status: "pass" } }) },
				{
					project: "compile",
					record: { case: "basics/nested", target: "vue", layers: { L1: { status: "pass" } } },
				},
				{ project: "browser:vue", record: hello({ L7: { status: "fail", message: "old" } }) },
				{
					project: "browser:vue",
					record: { case: "basics/nested", target: "vue", layers: { L7: { status: "pass" } } },
				},
			]);
			const result = summarise([full, filtered], both);
			expect(result.complete).toBe(true);
			expect(result.problems).toEqual([]);
			expect(result.matrix.cases["basics/hello"]?.vue?.L7).toBe("pass");
		});
	});

	describe("shards, which add up when every shard of one selection ran", () => {
		const both = { ...expected, cases: ["basics/hello", "basics/nested"] };
		const helloOnly = passing([hello({})]);
		const nestedOnly = passing([nested({})]);

		it("are a complete run once shards 1 to n of one count all reported", () => {
			const result = summarise(
				[
					everyProject(helloOnly, shard(1, 2)),
					everyProject(nestedOnly, { ...shard(2, 2), at: "2026-10-01T10:05:00.000Z" }),
				],
				both,
				{ requireComplete: true },
			);
			expect(result.problems).toEqual([]);
			expect(result.complete).toBe(true);
			expect(result.matrix.cases["basics/nested"]?.vue?.L7).toBe("pass");
			expect(result.markdown).toContain("Every project has records, from 2 runs");
			expect(result.markdown).toContain(
				"- `all+shard-1-of-2` (check, baseline pixels; only shard 1/2)",
			);
		});

		it("are partial while a shard is missing, and say which", () => {
			const result = summarise(
				[everyProject(helloOnly, shard(1, 3)), everyProject([], shard(3, 3))],
				both,
				{ requireComplete: true },
			);
			expect(result.complete).toBe(false);
			expect(result.problems).toEqual([
				"compile: only filtered runs ran it (shard 1/3, shard 3/3 without shard 2/3), so not every cell is checked.",
				"browser:vue: only filtered runs ran it (shard 1/3, shard 3/3 without shard 2/3), so not every cell is checked.",
				"basics/nested › vue › L1: missing (no test recorded it).",
				"basics/nested › vue › L7: missing (no test recorded it).",
			]);
		});

		it("only add up within one count", () => {
			const mixed = [everyProject(helloOnly, shard(1, 2)), everyProject(nestedOnly, shard(2, 3))];
			const partial = summarise(mixed, both);
			expect(partial.complete).toBe(false);
			expect(partial.markdown).toContain(
				"every project ran only in part (shard 1/2 without shard 2/2; shard 2/3 without shard 1/3, shard 3/3)",
			);
			// Shards 1/2 and 2/2 make a whole, whatever else ran.
			const whole = summarise([...mixed, everyProject(nestedOnly, shard(2, 2))], both);
			expect(whole.complete).toBe(true);
			expect(whole.problems).toEqual([]);
		});

		it("only add up within one selection of projects, without any other filter", () => {
			// Vitest cuts the files of the selected projects together: another selection, another cut.
			const browserOnly = everyProject(passing([nested({})], ["browser:vue"]), {
				...shard(2, 2),
				projects: ["browser:vue"],
			});
			const compileRun = run("compile", "compile", [
				hello({ L1: { status: "pass" } }),
				nested({ L1: { status: "pass" } }),
			]);
			const reselected = summarise(
				[compileRun, everyProject(helloOnly, shard(1, 2)), browserOnly],
				both,
			);
			expect(reselected.complete).toBe(false);
			expect(reselected.markdown).toContain(
				"1 project(s) ran only in part (shard 1/2 without shard 2/2; shard 2/2 without shard 1/2: browser:vue)",
			);
			const filtered = summarise(
				[
					everyProject(helloOnly, { ...shard(1, 2), filtered: "tests named /renders/" }),
					everyProject(nestedOnly, shard(2, 2)),
				],
				both,
			);
			expect(filtered.complete).toBe(false);
			expect(filtered.markdown).toContain(
				"every project ran only in part (tests named /renders/; shard 1/2; shard 2/2 without shard 1/2)",
			);
		});

		it("decide a quarantine entry stale from the records of every shard", () => {
			const entry: QuarantineEntry = {
				case: "basics/nested",
				target: "vue",
				layer: "L7",
				reason: "known",
				issue: "#9",
			};
			const result = summarise(
				[
					everyProject(helloOnly, { ...shard(1, 2), quarantine: [entry] }),
					everyProject(nestedOnly, { ...shard(2, 2), quarantine: [entry] }),
				],
				both,
			);
			expect(result.problems).toEqual([
				expect.stringMatching(
					/^basics\/nested › vue › L7: fail: stale quarantine entry: remove it\./,
				),
			]);
		});

		it("fail a project that no shard collected a test of", () => {
			const result = summarise(
				[
					everyProject(passing([hello({})], ["compile"]), {
						...shard(1, 2),
						empty: ["browser:vue"],
					}),
					everyProject(passing([nested({})], ["compile"]), {
						...shard(2, 2),
						empty: ["browser:vue"],
					}),
				],
				both,
			);
			expect(result.problems).toEqual([
				"browser:vue: collected zero tests in every shard. A project that runs nothing verifies nothing.",
				"basics/hello › vue › L7: missing (no test recorded it).",
				"basics/nested › vue › L7: missing (no test recorded it).",
			]);
		});
	});

	it("does not check completeness for a partial run, and says so", () => {
		const result = summarise([compile], expected);
		expect(result.complete).toBe(false);
		expect(result.problems).toEqual([]);
		expect(result.markdown).toContain("Partial run: 1 project(s) did not run (browser:vue)");
	});

	it("fails an incomplete run when every project must have run (CI)", () => {
		const result = summarise([compile], expected, { requireComplete: true });
		expect(result.complete).toBe(false);
		expect(result.problems).toEqual([
			"browser:vue: did not run (no parity matrix has its records).",
			"basics/hello › vue › L7: missing (no test recorded it).",
		]);
		expect(result.markdown).toContain("Incomplete: 1 project(s) did not run (browser:vue)");
	});

	it("fails a required project that never reported, in a partial run too (ADR-0160)", () => {
		const result = summarise([compile], expected, { requiredProjects: ["compile", "browser:vue"] });
		expect(result.complete).toBe(false);
		expect(result.problems).toEqual([
			"browser:vue: did not run (no parity matrix of this run has its records): its process ended before it reported.",
		]);
		expect(
			summarise([compile, browser], expected, { requiredProjects: ["compile", "browser:vue"] })
				.problems,
		).toEqual([]);
	});

	it("names a required project that never reported once, where every project must have run", () => {
		const result = summarise([compile], expected, {
			requireComplete: true,
			requiredProjects: ["compile", "browser:vue"],
		});
		expect(result.problems.filter((problem) => problem.startsWith("browser:vue:"))).toEqual([
			"browser:vue: did not run (no parity matrix has its records).",
		]);
	});

	it("reads a cell two projects record alike the same, whichever run ended first", () => {
		// `compile` and a browser project both record a case a target has no output for.
		const compileSkip = (at: string) =>
			run(
				"compile",
				"compile",
				[hello({ L7: { status: "skip", reason: "compile errors: no output" } })],
				{ at },
			);
		const browserSkip = (at: string) =>
			run(
				"browser-vue",
				"browser:vue",
				[hello({ L7: { status: "skip", reason: "no output: UF4001 (x)" } })],
				{ at },
			);
		const one = summarise(
			[compileSkip("2026-10-01T10:00:00.000Z"), browserSkip("2026-10-01T10:01:00.000Z")],
			expected,
		);
		const other = summarise(
			[browserSkip("2026-10-01T10:00:00.000Z"), compileSkip("2026-10-01T10:01:00.000Z")],
			expected,
		);
		expect(one.matrix.cases["basics/hello"]?.vue?.L7).toBe("skip(no output: UF4001 (x))");
		expect(other.matrix.cases["basics/hello"]?.vue?.L7).toBe("skip(no output: UF4001 (x))");
	});

	it("lists why cells are skipped or quarantined once, under the table", () => {
		const entry: QuarantineEntry = {
			case: "basics/hello",
			target: "react",
			layer: "L1",
			reason: "known",
			issue: "#12",
		};
		const skipped = run(
			"browser-vue",
			"browser:vue",
			[
				hello({ L7: { status: "skip", reason: "no output" } }),
				hello({ L1: { status: "quarantined", issue: "#12" } }, "react"),
			],
			{ quarantine: [entry] },
		);
		const result = summarise([{ ...compile, quarantine: [entry] }, skipped], {
			...expected,
			targets: ["react", "vue"],
		});
		expect(result.markdown).toContain("| react | quarantined | **missing** |");
		expect(result.markdown).toContain("| vue | pass | skip |");
		expect(result.markdown).toContain("- quarantined: #12: L1 on react.");
		// An entry for one browser says so.
		const firefox = [{ ...entry, browser: "firefox" as const }];
		expect(
			summarise(
				[
					{ ...compile, quarantine: firefox },
					{ ...skipped, quarantine: firefox },
				],
				{ ...expected, targets: ["react", "vue"] },
			).markdown,
		).toContain("- quarantined in firefox alone: #12: L1 on react.");
		expect(result.markdown).toContain("- skipped: no output: L7 on vue.");
	});

	it("reports failures by their first line, and unknown cases", () => {
		const failing = run("browser-vue", "browser:vue", [
			hello({ L7: { status: "fail", message: "dom differs\n- a\n+ b" } }),
			{ case: "basics/gone", target: "vue", layers: { L1: { status: "pass" } } },
		]);
		const result = summarise([compile, failing], expected);
		expect(result.problems).toEqual([
			"basics/gone: recorded, but not a case in the corpus.",
			"basics/hello › vue › L7: fail: dom differs (+2 more line(s))",
		]);
		expect(result.markdown).toContain("| vue | pass | **FAIL** |");
		expect(result.matrix.cases["basics/hello"]?.vue?.L7).toBe("fail: dom differs\n- a\n+ b");
	});

	describe("the quarantine, per cell across runs", () => {
		const entry: QuarantineEntry = {
			case: "basics/hello",
			target: "vue",
			layer: "L7",
			reason: "known",
			issue: "#7",
		};
		const projects = { ...expected, projects: ["compile", "browser:vue", "ssr:vue"] };
		const ssr = (outcome: UfLayerMeta["layers"]) =>
			run("ssr-vue", "ssr:vue", [hello(outcome)], { quarantine: [entry] });
		// Every run of one checkout applies the same quarantine.
		const compileQ = { ...compile, quarantine: [entry] };

		it("keeps an entry one project's record still needs", () => {
			const quarantined = run(
				"browser-vue",
				"browser:vue",
				[hello({ L7: { status: "quarantined", issue: "#7" } })],
				{
					quarantine: [entry],
				},
			);
			const result = summarise([compileQ, quarantined, ssr({ L7: { status: "pass" } })], projects);
			expect(result.problems).toEqual([]);
			expect(result.matrix.cases["basics/hello"]?.vue?.L7).toBe("quarantined(#7)");
		});

		it("fails a stale entry once every project ran and none of its records fails", () => {
			const passing = run("browser-vue", "browser:vue", [hello({ L7: { status: "pass" } })], {
				quarantine: [entry],
			});
			const result = summarise([compileQ, passing, ssr({ L7: { status: "pass" } })], projects);
			expect(result.problems).toEqual([
				expect.stringMatching(
					/^basics\/hello › vue › L7: fail: stale quarantine entry: remove it\./,
				),
			]);
		});

		it("does not decide staleness before every project ran", () => {
			const passing = run("browser-vue", "browser:vue", [hello({ L7: { status: "pass" } })], {
				quarantine: [entry],
			});
			const result = summarise([compileQ, passing], projects);
			expect(result.problems).toEqual([]);
			expect(result.markdown).toContain(
				"The quarantine entry of the newest run judges every record, but is not checked for staleness",
			);
		});

		describe("when an entry was removed between two merged runs", () => {
			const react: QuarantineEntry = { ...entry, target: "react" };
			const reactProjects = {
				...expected,
				projects: ["compile", "browser:react"],
				targets: ["react"],
			};
			const older = run("all", "compile", [hello({ L1: { status: "pass" } }, "react")], {
				quarantine: [react],
			});
			const newer = (outcome: UfLayerMeta["layers"]) =>
				run("browser-react", "browser:react", [hello(outcome, "react")], {
					at: "2026-10-01T11:00:00.000Z",
				});

			it("does not quarantine a cell that still fails", () => {
				const result = summarise(
					[older, newer({ L7: { status: "fail", message: "dom differs" } })],
					reactProjects,
				);
				expect(result.matrix.cases["basics/hello"]?.react?.L7).toBe("fail: dom differs");
				expect(result.problems).toEqual(["basics/hello › react › L7: fail: dom differs"]);
			});

			it("does not call the removed entry stale once the cell passes", () => {
				const result = summarise([older, newer({ L7: { status: "pass" } })], reactProjects);
				expect(result.problems).toEqual([]);
			});

			it("fails a cell an older run recorded under the removed entry", () => {
				const recorded = run(
					"browser-react",
					"browser:react",
					[hello({ L7: { status: "quarantined", issue: "#7" } }, "react")],
					{ quarantine: [react] },
				);
				const removed = run("compile", "compile", [hello({ L1: { status: "pass" } }, "react")], {
					at: "2026-10-01T11:00:00.000Z",
				});
				expect(summarise([recorded, removed], reactProjects).problems).toEqual([
					"basics/hello › react › L7: fail: quarantined for #7 by an older run, but no entry quarantines basics/hello › react › L7 any more: rerun its project to see the failure.",
				]);
			});
		});
	});
});

describe("writeSummary", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	const reports = () => {
		const root = mkdtempSync(join(tmpdir(), "uf-summary-"));
		const reportsDir = join(root, ".reports");
		mkdirSync(reportsDir);
		return { root, reportsDir };
	};

	it("writes the merged matrix and its Markdown, and appends to the step summary", () => {
		const { root, reportsDir } = reports();
		writeFileSync(join(reportsDir, "parity-matrix.compile.json"), stringifyMatrix(compile));
		writeFileSync(join(reportsDir, "parity-matrix.browser-vue.json"), stringifyMatrix(browser));
		const stepSummary = join(root, "step-summary.md");
		writeFileSync(stepSummary, "# Earlier step\n");
		const result = writeSummary({ reportsDir, expected, stepSummary });
		expect(JSON.parse(readFileSync(join(reportsDir, "parity-matrix.json"), "utf8"))).toEqual(
			result.matrix,
		);
		expect(readFileSync(join(reportsDir, "parity-matrix.md"), "utf8")).toBe(result.markdown);
		expect(readFileSync(stepSummary, "utf8")).toBe(`# Earlier step\n${result.markdown}\n`);
	});

	it("names an engine's matrix after it, and says how L10 and the font audit ran there", () => {
		const { reportsDir } = reports();
		writeFileSync(join(reportsDir, "parity-matrix.compile.json"), stringifyMatrix(compile));
		writeFileSync(join(reportsDir, "parity-matrix.browser-vue.json"), stringifyMatrix(browser));
		const result = writeSummary({ reportsDir, expected, browser: "webkit" });
		expect(JSON.parse(readFileSync(join(reportsDir, "parity-matrix.webkit.json"), "utf8"))).toEqual(
			result.matrix,
		);
		expect(readFileSync(join(reportsDir, "parity-matrix.webkit.md"), "utf8")).toBe(result.markdown);
		expect(result.markdown).toContain("## Unframework parity matrix in webkit");
		expect(result.markdown).toContain(
			"The browser projects ran in webkit: L10 compared each target with the reference's capture in this run, and the font audit was skipped (CDP reports the font each glyph used, and only Chromium has CDP).",
		);
		// An engine's merged matrix is not read back as a partial one.
		expect(writeSummary({ reportsDir, expected, browser: "webkit" }).matrix.runs).toHaveLength(2);
	});

	it("summarises only the runs that ended since a time, and fails when there is none", () => {
		const { reportsDir } = reports();
		writeFileSync(join(reportsDir, "parity-matrix.compile.json"), stringifyMatrix(compile));
		const later = run("browser-vue", "browser:vue", [hello({ L7: { status: "pass" } })], {
			at: "2026-10-01T12:00:00.000Z",
		});
		writeFileSync(join(reportsDir, "parity-matrix.browser-vue.json"), stringifyMatrix(later));
		const since = new Date("2026-10-01T11:00:00.000Z");
		expect(writeSummary({ reportsDir, expected, since }).matrix.projects).toEqual(["browser:vue"]);
		expect(() =>
			writeSummary({ reportsDir, expected, since: new Date("2026-10-01T13:00:00.000Z") }),
		).toThrow(/No run wrote a parity matrix .* since 2026-10-01T13:00:00\.000Z/);
	});

	it("requires every project when CI is set, unless told otherwise", () => {
		const { reportsDir } = reports();
		writeFileSync(join(reportsDir, "parity-matrix.compile.json"), stringifyMatrix(compile));
		const missing = "browser:vue: did not run (no parity matrix has its records).";
		vi.stubEnv("CI", "true");
		expect(writeSummary({ reportsDir, expected }).problems).toContain(missing);
		expect(writeSummary({ reportsDir, expected, requireComplete: false }).problems).toEqual([]);
		vi.stubEnv("CI", "");
		expect(writeSummary({ reportsDir, expected }).problems).toEqual([]);
		expect(writeSummary({ reportsDir, expected, requireComplete: true }).problems).toContain(
			missing,
		);
	});

	it("fails loudly when no run wrote a matrix, or one is of an older format", () => {
		const { reportsDir } = reports();
		expect(() => writeSummary({ reportsDir, expected })).toThrow(/No parity-matrix/);
		writeFileSync(
			join(reportsDir, "parity-matrix.all.json"),
			JSON.stringify({ version: 1, run: "all", projects: [], cases: {} }),
		);
		expect(() => writeSummary({ reportsDir, expected })).toThrow(
			new RegExp(`version 1, not ${MATRIX_VERSION}`),
		);
	});
});

describe("summarise: parity scenarios", () => {
	const twoTargets: SummaryExpectations = {
		projects: ["compile", "browser:vue", "browser:react"],
		cases: ["basics/hello"],
		targets: ["vue", "react"],
		liveLayers: ["L1", "L7"],
		notLiveReason: "not live in M1",
	};

	/** What one target's test checked: its scenarios, or the reason it was skipped. */
	type Checked =
		| Array<string>
		| { skipped: string }
		| { standIn: string }
		| { stopped: string; scenarios: Array<string> };

	/**
	 * A run of every project in which each target's browser tests checked these scenarios, by
	 * test name (`basics/hello > <name>`).
	 */
	function scenarios(
		byTarget: Record<string, Record<string, Checked>>,
		options: {
			filtered?: string;
			reference?: string | null;
			references?: Record<string, string>;
		} = {},
	): PartialMatrix {
		return buildPartialMatrix({
			run: options.filtered ? "all+filtered-abc" : "all",
			projects: [...twoTargets.projects],
			records: [
				...twoTargets.targets.map((target) => ({
					project: "compile",
					record: { ...hello({ L1: { status: "pass" } }, target), test: "compile > hello" },
				})),
				...Object.entries(byTarget).flatMap(([target, tests]) =>
					Object.entries(tests).map(([name, checked]) => ({
						project: `browser:${target}`,
						record: {
							...(Array.isArray(checked)
								? { ...hello({ L7: { status: "pass" } }, target), scenarios: checked }
								: "stopped" in checked
									? { ...hello({ L7: { status: "pass" } }, target), ...checked }
									: "standIn" in checked
										? {
												...hello({ L7: { status: "fail", message: checked.standIn } }, target),
												standIn: checked.standIn,
											}
										: {
												...hello({ L7: { status: "skip", reason: checked.skipped } }, target),
												skipped: checked.skipped,
											}),
							test: `basics/hello > ${name}`,
						},
					})),
				),
			],
			finishedAt: "2026-10-01T10:00:00.000Z",
			mode: check,
			filtered: options.filtered ?? null,
			shard: null,
			empty: [],
			quarantine: [],
			reference: options.reference === undefined ? "vue" : options.reference,
			...(options.references ? { references: options.references } : {}),
		});
	}

	const SKIPPED = { skipped: "requires interactivity: react runs nothing (fixture)" };
	const SUFFIX =
		"Every target runs the same spec, so every target checks the same scenarios, unless it skips a test by capability, has no output for the case, cannot compile it yet, or stops at a quarantined assertion.";

	it("passes when every target's tests check the reference's scenarios, in any order", () => {
		const result = summarise(
			[
				scenarios({
					vue: { renders: ["initial"], updates: ["after-click", "rerendered"] },
					react: { renders: ["initial"], updates: ["rerendered", "after-click"] },
				}),
			],
			twoTargets,
		);
		expect(result.complete).toBe(true);
		expect(result.problems).toEqual([]);
		expect(result.matrix.tests["basics/hello"]).toEqual({
			react: {
				"basics/hello > renders": { scenarios: ["initial"] },
				"basics/hello > updates": { scenarios: ["after-click", "rerendered"] },
			},
			vue: {
				"basics/hello > renders": { scenarios: ["initial"] },
				"basics/hello > updates": { scenarios: ["after-click", "rerendered"] },
			},
		});
	});

	it("judges a case that names its own reference against that target's scenarios", () => {
		// ADR-0057: Vue has no output for the case, and React writes its expectations.
		const run = scenarios(
			{
				vue: { renders: { skipped: "no output: UF4001 (fixture)" } },
				react: { renders: ["initial"] },
			},
			{ references: { "basics/hello": "react" } },
		);
		expect(summarise([run], twoTargets).problems).toEqual([]);
		expect(
			summarise(
				[
					scenarios(
						{
							vue: { renders: { skipped: "no output: UF4001 (fixture)" } },
							react: { renders: ["initial"] },
						},
						{},
					),
				],
				twoTargets,
			).problems,
		).toEqual([
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > renders" checks initial, which vue never checks (it skipped the test: no output: UF4001 (fixture)). ${SUFFIX}`,
		]);
	});

	it("fails a target whose test leaves out a scenario, or checks one the reference never does", () => {
		expect(
			summarise(
				[
					scenarios({
						vue: { renders: ["initial", "rerendered"] },
						react: { renders: ["initial"] },
					}),
				],
				twoTargets,
			).problems,
		).toEqual([
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > renders" never checks rerendered. ${SUFFIX}`,
		]);
		expect(
			summarise(
				[
					scenarios({
						vue: { renders: ["initial"] },
						react: { renders: ["initial", "react-only"] },
					}),
				],
				twoTargets,
			).problems,
		).toEqual([
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > renders" checks react-only, which vue never checks. ${SUFFIX}`,
		]);
	});

	it("compares test by test: a scenario checked by another test of the target counts not", () => {
		const result = summarise(
			[
				scenarios({
					vue: { first: ["initial"], second: ["after-click"] },
					react: { first: ["initial", "after-click"], second: [] },
				}),
			],
			twoTargets,
		);
		expect(result.problems).toEqual([
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > first" checks after-click, which vue never checks; "basics/hello > second" never checks after-click. ${SUFFIX}`,
		]);
	});

	it("fails a target that never ran a test the reference ran, or ran one it did not", () => {
		// React recorded nothing at all: its cell is missing too.
		expect(
			summarise([scenarios({ vue: { renders: ["initial"] }, react: {} })], twoTargets).problems,
		).toEqual([
			"basics/hello › react › L7: missing (no test recorded it).",
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > renders" never checks initial. ${SUFFIX}`,
		]);
		expect(
			summarise([scenarios({ vue: {}, react: { extra: ["initial"] } })], twoTargets).problems,
		).toEqual([
			"basics/hello › vue › L7: missing (no test recorded it).",
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > extra" checks initial, which vue never checks. ${SUFFIX}`,
		]);
	});

	it("excuses a test a target skipped by capability, and only that test", () => {
		expect(
			summarise(
				[
					scenarios({
						vue: { renders: ["initial"], updates: ["after-click"] },
						react: { renders: ["initial"], updates: SKIPPED },
					}),
				],
				twoTargets,
			).problems,
		).toEqual([]);
		expect(
			summarise(
				[
					scenarios({
						vue: { renders: ["initial"], updates: ["after-click"] },
						react: { renders: [], updates: SKIPPED },
					}),
				],
				twoTargets,
			).problems,
		).toEqual([
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > renders" never checks initial. ${SUFFIX}`,
		]);
		// A test the reference skipped has no expectations for another target to check.
		expect(
			summarise(
				[scenarios({ vue: { updates: SKIPPED }, react: { updates: ["after-click"] } })],
				twoTargets,
			).problems,
		).toEqual([
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > updates" checks after-click, which vue never checks (it skipped the test: ${SKIPPED.skipped}). ${SUFFIX}`,
		]);
	});

	it("excuses a test a target ran against a stand-in, on that target alone (ADR-0068)", () => {
		const STAND_IN = { standIn: "react cannot compile basics/hello yet (fixture)" };
		const run = scenarios({
			vue: { renders: ["initial"], updates: ["after-click"] },
			react: { renders: STAND_IN, updates: STAND_IN },
		});
		expect(summarise([run], twoTargets).problems).toEqual([
			// Its cells fail: only its scenarios are excused, not its layers.
			expect.stringContaining("basics/hello › react › L7: fail"),
		]);
		expect(summarise([run], twoTargets).matrix.tests["basics/hello"]?.react).toEqual({
			"basics/hello > renders": { scenarios: [], standIn: STAND_IN.standIn },
			"basics/hello > updates": { scenarios: [], standIn: STAND_IN.standIn },
		});
	});

	it("excuses a test that stopped at a quarantined assertion, on either side, and only that test", () => {
		const STOPPED = { stopped: "#8", scenarios: ["initial"] };
		const all = ["initial", "after-click"];
		const problems = (byTarget: Record<string, Record<string, Checked>>) =>
			summarise([scenarios(byTarget)], twoTargets).problems;
		expect(problems({ vue: { updates: all }, react: { updates: STOPPED } })).toEqual([]);
		expect(problems({ vue: { updates: STOPPED }, react: { updates: all } })).toEqual([]);
		expect(
			problems({
				vue: { renders: ["initial"], updates: STOPPED },
				react: { renders: [], updates: all },
			}),
		).toEqual([
			`basics/hello › react: its parity scenarios differ from vue's: "basics/hello > renders" never checks initial. ${SUFFIX}`,
		]);
		const { markdown } = summarise(
			[scenarios({ vue: { updates: STOPPED }, react: { updates: all } })],
			twoTargets,
		);
		expect(markdown).toContain(
			'- stopped at a quarantined assertion on vue: "basics/hello > updates" (#8).',
		);
	});

	it("excuses every test of a case a target has no output for, on that target alone", () => {
		const NO_OUTPUT = { skipped: "no output: UF4001 (The react target does not support x: y.)" };
		expect(
			summarise(
				[
					scenarios({
						vue: { renders: ["initial"], updates: ["after-click"] },
						react: { renders: NO_OUTPUT, updates: NO_OUTPUT },
					}),
				],
				twoTargets,
			).problems,
		).toEqual([]);
	});

	it("lists the tests a target skipped by capability under the case's table", () => {
		const { markdown } = summarise(
			[
				scenarios({
					vue: { renders: ["initial"], updates: ["after-click"] },
					react: { renders: ["initial"], updates: SKIPPED },
				}),
			],
			twoTargets,
		);
		expect(markdown).toContain(
			`- skipped on react by capability: "basics/hello > updates" (${SKIPPED.skipped}).`,
		);
		const noOutput = summarise(
			[
				scenarios({
					vue: { renders: ["initial"] },
					react: { renders: { skipped: "no output: UF4001 (…)" } },
				}),
			],
			twoTargets,
		).markdown;
		expect(noOutput).toContain(
			`- skipped on react for want of output: "basics/hello > renders" (no output: UF4001 (…)).`,
		);
	});

	it("compares only once every project ran all its tests, as it does the missing cells", () => {
		const filtered = scenarios(
			{ vue: { renders: ["initial", "rerendered"] }, react: { renders: ["initial"] } },
			{ filtered: "tests named /initial/" },
		);
		expect(summarise([filtered], twoTargets).problems).toEqual([]);
		expect(
			summarise([filtered], twoTargets, { requireComplete: true }).problems.filter((problem) =>
				problem.includes("parity scenarios"),
			),
		).toHaveLength(1);
	});

	it("has nothing to compare without a reference, or when the reference is not selected", () => {
		const differing = {
			vue: { renders: ["initial", "rerendered"] },
			react: { renders: ["initial"] },
		};
		expect(summarise([scenarios(differing, { reference: null })], twoTargets).problems).toEqual([]);
		expect(
			summarise([scenarios(differing)], { ...twoTargets, targets: ["react"] }).problems,
		).toEqual([]);
	});
});

describe("summarise: skips on live layers", () => {
	const skipped = (reason: string, capabilities?: ReadonlyArray<string>) =>
		summarise(
			[
				everyProject([
					{ project: "compile", record: hello({ L1: { status: "pass" } }) },
					{ project: "browser:vue", record: hello({ L7: { status: "skip", reason } }) },
				]),
			],
			{ ...expected, ...(capabilities ? { capabilities } : {}) },
		).problems;

	it("accepts a capability the target lacks, and every mechanical cause", () => {
		for (const reason of [
			"requires interactivity: Astro components render on the server only",
			"compile errors: no output",
			"no spec: a diagnostics case renders in no browser",
			LIVE_REFERENCE_SKIP,
			"the component did not render (L6)",
			"no scripted interaction",
			"no output: UF4001 (The qwik target does not support conditional-event-control: …)",
		]) {
			expect(skipped(reason, ["interactivity"]), reason).toEqual([]);
		}
	});

	it("fails a skip that names no capability or mechanical cause, or an unknown capability", () => {
		expect(skipped("flaky on CI")).toEqual([
			expect.stringMatching(
				/^basics\/hello › vue › L7: skipped \(flaky on CI\), which names no capability its target lacks/,
			),
		]);
		expect(skipped("requires time-travel: no clock", ["interactivity"])).toEqual([
			'basics/hello › vue › L7: skipped for "time-travel", which is not a capability.',
		]);
		// A layer that is not live is the summary's own skip.
		expect(
			summarise(
				[
					everyProject([
						{ project: "compile", record: hello({ L1: { status: "pass" } }) },
						{
							project: "browser:vue",
							record: hello({ L7: { status: "pass" }, L8: { status: "skip", reason: "later" } }),
						},
					]),
				],
				expected,
			).problems,
		).toEqual([]);
	});
});

describe("summarise: a reference that did not finish some cases (ADR-0091)", () => {
	const dropExpected: SummaryExpectations = {
		projects: ["compile", "browser:vue", "browser:react"],
		cases: ["basics/hello", "basics/nested"],
		targets: ["vue", "react"],
		liveLayers: ["L1", "L7", "L10"],
		notLiveReason: "not live in M1",
	};
	const blocked = { status: "skip", reason: referenceNotRunSkip("browser:vue") } as const;
	const closed =
		"Failed to run the test cases/basics/nested/nested.test.ts; caused by: [vitest] Browser connection was closed while running tests. Was the page closed unexpectedly?";
	const at = (caseId: string, target: string, layers: UfLayerMeta["layers"]): UfLayerMeta => ({
		case: caseId,
		target,
		layers,
		test: `${caseId} > renders`,
		scenarios: ["initial"],
	});

	/**
	 * One run of every project: vue finished basics/hello but not basics/nested, so react's L10 of
	 * nested had nothing to compare with, and vue recorded no browser layer of it.
	 */
	function dropped(
		options: {
			errors?: Array<string>;
			filtered?: string;
			extra?: Array<{ project: string; record: UfLayerMeta }>;
			quarantine?: Array<QuarantineEntry>;
		} = {},
	): PartialMatrix {
		const cases = ["basics/hello", "basics/nested"];
		return buildPartialMatrix({
			run: options.filtered ? "all+filtered-abc" : "all",
			projects: [...dropExpected.projects],
			records: [
				...cases.flatMap((caseId) =>
					dropExpected.targets.map((target) => ({
						project: "compile",
						record: { case: caseId, target, layers: { L1: { status: "pass" } } } as UfLayerMeta,
					})),
				),
				{
					project: "browser:vue",
					record: at("basics/hello", "vue", {
						L7: { status: "pass" },
						L10: { status: "skip", reason: LIVE_REFERENCE_SKIP },
					}),
				},
				{
					project: "browser:react",
					record: at("basics/hello", "react", { L7: { status: "pass" }, L10: { status: "pass" } }),
				},
				{
					project: "browser:react",
					record: at("basics/nested", "react", { L7: { status: "pass" }, L10: blocked }),
				},
				...(options.extra ?? []),
			],
			finishedAt: "2026-10-01T10:00:00.000Z",
			mode: { update: false, pixels: "live", canary: null },
			filtered: options.filtered ?? null,
			shard: null,
			empty: [],
			quarantine: options.quarantine ?? [],
			reference: "vue",
			...(options.errors ? { errors: options.errors } : {}),
		});
	}

	it("folds the blocked cells, the reference's missing cells and the scenario differences into one problem, never green", () => {
		const { problems } = summarise([dropped()], dropExpected);
		expect(problems).toEqual([
			"browser:vue did not finish 1 of its spec files in this run (basics/nested); 1 follower cell(s) could not be compared at L10. Vitest reported: no error.",
		]);
	});

	it("quotes the errors Vitest reported outside every test in the run", () => {
		const { problems } = summarise([dropped({ errors: [closed] })], dropExpected);
		expect(problems).toHaveLength(1);
		expect(problems[0]).toContain("browser:vue did not finish 1 of its spec files");
		expect(problems[0]).toContain(`Vitest reported: ${closed}.`);
	});

	it("names the first few errors and counts the rest", () => {
		const errors = ["one", "two", "three", "four", "five"];
		const { problems } = summarise([dropped({ errors })], dropExpected);
		expect(problems[0]).toContain("Vitest reported: one, two, three, and 2 more.");
	});

	it("lists the drop first and keeps every problem it did not cause", () => {
		const { problems } = summarise(
			[
				dropped({
					extra: [
						{
							project: "browser:react",
							record: at("basics/hello", "react", {
								L7: { status: "fail", message: "the DOM differs" },
							}),
						},
					],
				}),
			],
			dropExpected,
		);
		expect(problems).toHaveLength(2);
		expect(problems[0]).toMatch(/^browser:vue did not finish 1 of its spec files/);
		expect(problems[1]).toBe("basics/hello › react › L7: fail: the DOM differs");
	});

	it("still fails a partial run, which checks no missing cell", () => {
		const { problems } = summarise([dropped({ filtered: "files matching nested" })], dropExpected);
		expect(problems).toEqual([expect.stringMatching(/^browser:vue did not finish 1 of/)]);
	});

	it("folds a blocked cell under a quarantine entry, which would otherwise read as stale", () => {
		const quarantine: Array<QuarantineEntry> = [
			{ case: "basics/nested", target: "react", layer: "L10", reason: "x", issue: "UXF-1" },
		];
		const { problems } = summarise([dropped({ quarantine })], dropExpected);
		expect(problems).toEqual([expect.stringMatching(/^browser:vue did not finish 1 of/)]);
	});

	it("keeps the reference's missing cells of a case it did not drop", () => {
		const { problems } = summarise(
			[
				dropped({
					extra: [
						{
							project: "compile",
							record: { case: "basics/other", target: "vue", layers: { L1: { status: "pass" } } },
						},
					],
				}),
			],
			{ ...dropExpected, cases: [...dropExpected.cases, "basics/other"] },
		);
		expect(problems).toContain("basics/other › vue › L7: missing (no test recorded it).");
		expect(problems).toContain("basics/other › react › L10: missing (no test recorded it).");
	});
});
