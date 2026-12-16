import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { BaseSequencer } from "vitest/node";
import type { TestSpecification, Vitest } from "vitest/node";

import { listCases } from "./cases.ts";
import { CASES_DIR, ROOT } from "./paths.ts";
import { asyncRuntimeSpecs, harnessSequencer, lastSpecs, runLast } from "./sequencer.ts";

const LEAKING = join(CASES_DIR, "sourcemaps/mounted-throws/mounted-throws.test.ts");
const spec = (area: string): string => join(CASES_DIR, `${area}/${area.split("/")[1]}.test.ts`);

/** A spec as `BaseSequencer` reads it: its project's name, group and isolation, and its file. */
function fake(project: string, moduleId: string, groupOrder: number, isolate = false) {
	return {
		project: { name: project, config: { sequence: { groupOrder }, isolate } },
		moduleId,
	};
}

/**
 * A Vitest whose cache holds the same passed result for every spec, so `BaseSequencer` keeps each
 * project's order. Vitest 5.1 sorts a spec with no cached result by its size on disk, which would
 * order the real specs above by their size.
 */
const ctx = {
	config: { root: ROOT },
	cache: { getTestSpecificationResult: () => ({ failed: false, duration: 0 }) },
} as unknown as Vitest;

const names = (
	specs: ReadonlyArray<{ project: { name: string }; moduleId: string }>,
): Array<string> => specs.map((s) => `${s.project.name} ${s.moduleId.slice(CASES_DIR.length + 1)}`);

describe("the harness's sequencer (ADR-0106)", () => {
	it("runs Vue's leaking spec last in its hydrate project, and moves nothing else", () => {
		const last = new Map([["hydrate:vue", new Set([LEAKING])]]);
		const sorted = runLast(
			[
				fake("hydrate:vue", spec("events/guard-controls"), 4),
				fake("hydrate:vue", LEAKING, 4),
				fake("hydrate:vue", spec("state/counter"), 4),
				fake("hydrate:vue", spec("teleport/basic"), 4),
				fake("hydrate:react", spec("state/counter"), 4),
				fake("hydrate:react", LEAKING, 4),
			],
			last,
		);
		expect(names(sorted)).toEqual([
			"hydrate:vue events/guard-controls/guard-controls.test.ts",
			"hydrate:vue state/counter/counter.test.ts",
			"hydrate:vue teleport/basic/basic.test.ts",
			"hydrate:vue sourcemaps/mounted-throws/mounted-throws.test.ts",
			"hydrate:react state/counter/counter.test.ts",
			"hydrate:react sourcemaps/mounted-throws/mounted-throws.test.ts",
		]);
	});

	it("keeps the leaking spec in place when its project runs nothing else or it is already last", () => {
		const last = new Map([["hydrate:vue", new Set([LEAKING])]]);
		const alone = [fake("browser:vue", spec("state/counter"), 1), fake("hydrate:vue", LEAKING, 4)];
		expect(runLast(alone, last)).toEqual(alone);
		const already = [
			fake("hydrate:vue", spec("state/counter"), 4),
			fake("hydrate:vue", LEAKING, 4),
		];
		expect(runLast(already, last)).toEqual(already);
		expect(runLast([], last)).toEqual([]);
	});

	it("keeps BaseSequencer's order of groups, projects and every other file", async () => {
		const Sequencer = harnessSequencer(listCases());
		const files = [
			fake("hydrate:vue", spec("events/guard-controls"), 4),
			fake("browser:react", spec("state/counter"), 2),
			fake("hydrate:vue", LEAKING, 4),
			fake("browser:vue", LEAKING, 1, true),
			fake("hydrate:react", spec("state/counter"), 4),
			fake("browser:vue", spec("state/counter"), 1, true),
			fake("hydrate:vue", spec("state/counter"), 4),
			fake("browser:react", LEAKING, 2),
		] as unknown as Array<TestSpecification>;
		const base = await new BaseSequencer(ctx).sort(files);
		const sorted = await new Sequencer(ctx).sort(files);
		expect(names(base)).toEqual([
			"browser:vue sourcemaps/mounted-throws/mounted-throws.test.ts",
			"browser:vue state/counter/counter.test.ts",
			"browser:react state/counter/counter.test.ts",
			"browser:react sourcemaps/mounted-throws/mounted-throws.test.ts",
			"hydrate:react state/counter/counter.test.ts",
			"hydrate:vue events/guard-controls/guard-controls.test.ts",
			"hydrate:vue sourcemaps/mounted-throws/mounted-throws.test.ts",
			"hydrate:vue state/counter/counter.test.ts",
		]);
		// The browser projects and the other hydrate projects keep their order.
		expect(names(sorted)).toEqual([
			...names(base).slice(0, 6),
			"hydrate:vue state/counter/counter.test.ts",
			"hydrate:vue sourcemaps/mounted-throws/mounted-throws.test.ts",
		]);
	});

	it("runs Svelte's async-runtime specs last in its page projects, in their own order (ADR-0151)", async () => {
		const Sequencer = harnessSequencer(listCases());
		const areas = [
			"async-setup/rows",
			"effects/pre-and-post",
			"async-setup/chained",
			"state/counter",
		];
		const projects: Array<[string, number]> = [
			["browser:react", 2],
			["browser:svelte", 2],
			["hydrate:svelte", 4],
			["hydrate:vue", 4],
		];
		const files = projects.flatMap(([project, group]) =>
			areas.map((area) => fake(project, spec(area), group)),
		) as unknown as Array<TestSpecification>;
		files.push(fake("hydrate:vue", LEAKING, 4) as unknown as TestSpecification);
		files.unshift(files.pop()!);
		const base = await new BaseSequencer(ctx).sort(files);
		const sorted = await new Sequencer(ctx).sort(files);
		const of = (specs: Array<TestSpecification>, project: string): Array<string> =>
			names(specs.filter((each) => each.project.name === project)).map(
				(name) => name.split("/")[1]!,
			);
		// The base order starts with an async-runtime spec, as a run's cached durations can.
		expect(of(base, "hydrate:svelte")).toEqual(["rows", "pre-and-post", "chained", "counter"]);
		for (const project of ["browser:svelte", "hydrate:svelte"]) {
			expect(of(sorted, project)).toEqual(["pre-and-post", "counter", "rows", "chained"]);
		}
		expect(of(sorted, "browser:react")).toEqual(of(base, "browser:react"));
		expect(of(sorted, "hydrate:vue")).toEqual([
			"rows",
			"pre-and-post",
			"chained",
			"counter",
			"mounted-throws",
		]);
	});

	it("finds the cases whose Svelte output awaits at its top, and no other", async () => {
		const cases = listCases();
		const found = await asyncRuntimeSpecs(cases);
		expect(
			cases.filter((info) => info.spec && found.has(info.spec)).map((info) => info.id),
		).toEqual([
			"async-setup/chained",
			"async-setup/nested",
			"async-setup/props",
			"async-setup/provide",
			"async-setup/rerun",
			"async-setup/resolved",
			"async-setup/rows",
			"bindings/popover-attributes",
			"context/siblings",
		]);
	});

	it("finds no async-runtime spec in a case with no Svelte output or no spec", async () => {
		const dir = join(CASES_DIR, "async-setup/resolved");
		expect(await asyncRuntimeSpecs([{ dir, spec: undefined }])).toEqual(new Set());
		const absent = join(CASES_DIR, "async-setup/no-such-case");
		expect(await asyncRuntimeSpecs([{ dir: absent, spec: join(absent, "x.test.ts") }])).toEqual(
			new Set(),
		);
	});

	it("finds each listed case's spec in the corpus, and refuses one that has none", () => {
		expect(lastSpecs(listCases())).toEqual(new Map([["hydrate:vue", new Set([LEAKING])]]));
		expect(() => lastSpecs(listCases(), { vue: { case: "sourcemaps/no-such-case" } })).toThrow(
			/sourcemaps\/no-such-case for vue, which is not a case with a spec/,
		);
		expect(() =>
			lastSpecs([{ id: "diagnostics/x", spec: undefined }], { vue: { case: "diagnostics/x" } }),
		).toThrow(/diagnostics\/x/);
	});
});
