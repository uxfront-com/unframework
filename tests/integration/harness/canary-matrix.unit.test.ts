// The canary jobs of a run (ADR-0188), from scripts/canary-matrix.ts: a pull request and the merge
// queue run one shard of each sharded canary, by the run's number, and the nightly and a run by hand
// run them all. The script can't load the harness, so what its list says of each canary's projects is
// held here to `canaryProjects`. canaries.unit.test.ts holds the shard counts and the workflows.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { parseArguments, selectCanaries, shardCases } from "../scripts/canaries.ts";
import {
	CANARY_ENTRIES,
	canaryJobs,
	canarySteps,
	packSteps,
	SAMPLE_JOBS,
	shardOfTurn,
} from "../scripts/canary-matrix.ts";
import type { CanaryStep } from "../scripts/canary-matrix.ts";
import { CANARIES, canaryProjects, isPageKind } from "./canaries.ts";
import { listCases } from "./cases.ts";

const SCRIPT = fileURLToPath(new URL("../scripts/canary-matrix.ts", import.meta.url));
const SAMPLED = ["pull_request", "merge_group"] as const;
const FULL = ["workflow_dispatch", "schedule"] as const;

/** The canaries of a run, whichever job runs them. */
function allSteps(event: string, turn?: number): Array<CanaryStep> {
	const { page, node } = canarySteps(event, turn);
	return [...page, ...node];
}

describe("the canary matrix", () => {
	it("says of each entry which projects its canaries run", () => {
		for (const { canaries, projects } of CANARY_ENTRIES) {
			const kinds = selectCanaries([canaries]).flatMap(canaryProjects);
			const pages = kinds.some(isPageKind);
			const nodes = kinds.some((kind) => !isPageKind(kind));
			expect(projects, canaries).toBe(pages ? (nodes ? "both" : "page") : "node");
		}
	});

	it("runs shard `turn mod n + 1`, so n turns in a row run each shard once", () => {
		expect([0, 1, 4, 5, 7].map((turn) => shardOfTurn(turn, 5))).toEqual([1, 2, 5, 1, 3]);
		for (const { canaries, shards } of CANARY_ENTRIES) {
			if (shards === undefined) {
				continue;
			}
			for (const first of [0, 1, 7, 68, 1000]) {
				const ran = Array.from({ length: shards }, (_, index) => {
					const steps = allSteps("pull_request", first + index).filter(
						(step) => step.canaries === canaries,
					);
					expect(steps, canaries).toHaveLength(1);
					return parseArguments(steps[0]!.args.split(" ")).shard;
				});
				expect(ran.map((shard) => shard?.count)).toEqual(ran.map(() => shards));
				expect(ran.map((shard) => shard!.index).toSorted((a, b) => a - b)).toEqual(
					Array.from({ length: shards }, (_, index) => index + 1),
				);
			}
		}
	});

	it.each(SAMPLED)("runs each entry once on %s", (event) => {
		const { page, node } = canarySteps(event, 7);
		expect(page).toHaveLength(14);
		expect(node.map(({ name }) => name)).toEqual([
			"L1",
			"L2",
			"L3",
			"L4",
			"L5",
			"L6-wrong-text",
			"L14-map-shifted",
			"L14-ssr-map-shifted",
			"L15",
		]);
		const steps = [...page, ...node];
		expect(steps.map(({ canaries }) => canaries).toSorted()).toEqual(
			CANARY_ENTRIES.map(({ canaries }) => canaries).toSorted(),
		);
		expect(steps.filter(({ name }) => name.includes(", shard "))).toHaveLength(13);
		expect(steps).toContainEqual(
			expect.objectContaining({ name: "L8, shard 3/5", canaries: "L8", args: "L8 --shard 3/5" }),
		);
	});

	// ADR-0192: eight jobs, beside the twelve of a run with no canary, fill the organization's twenty
	// runners and no more.
	it.each(SAMPLED)(
		"packs a sample into at most eight jobs, and drops no canary, on %s",
		(event) => {
			// Every shard count divides 60, so these turns give every sample.
			for (let turn = 0; turn < 60; turn++) {
				const jobs = canaryJobs(event, turn);
				expect(jobs.page.length + jobs.node.length).toBeLessThanOrEqual(8);
				const steps = canarySteps(event, turn);
				for (const kind of ["page", "node"] as const) {
					expect(jobs[kind].length).toBeLessThanOrEqual(SAMPLE_JOBS[kind].jobs);
					for (const { name, canaries } of jobs[kind]) {
						expect(canaries.length, name).toBeLessThanOrEqual(SAMPLE_JOBS[kind].steps);
						expect(name).toBe(canaries.map((step) => step.name).join(" + "));
					}
					expect(
						jobs[kind].flatMap(({ canaries }) => canaries.map(({ args }) => args)).toSorted(),
					).toEqual(steps[kind].map(({ args }) => args).toSorted());
				}
			}
		},
	);

	// The job's twenty minutes, less five for the container, the install and a slow run.
	it("keeps a packed job's measured time under fifteen minutes", () => {
		for (let turn = 0; turn < 60; turn++) {
			const steps = canarySteps("pull_request", turn);
			for (const kind of ["page", "node"] as const) {
				for (const job of packSteps(steps[kind], SAMPLE_JOBS[kind])) {
					const seconds = job.reduce((sum, step) => sum + step.seconds, 0);
					expect(seconds, job.map(({ name }) => name).join(" + ")).toBeLessThan(15 * 60);
				}
			}
		}
	});

	it("evens out the jobs by time, and refuses canaries that don't fit", () => {
		const step = (name: string, seconds: number) => ({ name, canaries: name, args: name, seconds });
		const steps = [step("a", 5), step("b", 4), step("c", 3), step("d", 3), step("e", 3)];
		// The longest first alone gives 8 and 10.
		expect(
			packSteps(steps, { jobs: 2, steps: 3 }).map((job) => job.map(({ name }) => name).toSorted()),
		).toEqual([
			["a", "b"],
			["c", "d", "e"],
		]);
		expect(() => packSteps(steps, { jobs: 2, steps: 2 })).toThrow(/5 canaries don't fit 2 jobs/);
	});

	it("needs a turn for a sample, and has no rule for another event", () => {
		for (const event of SAMPLED) {
			expect(() => canaryJobs(event, undefined), event).toThrow(/needs --turn/);
		}
		for (const event of ["push", ""]) {
			expect(() => canaryJobs(event, 7), event).toThrow(/no rule for the event/);
		}
	});

	it.each(FULL)("runs every canary on every case once on %s", (event) => {
		const steps = allSteps(event, 7);
		expect(steps).toHaveLength(45);
		// Each in a job of its own.
		const { page, node } = canaryJobs(event, 7);
		expect([...page, ...node]).toEqual(
			steps.map(({ name, args }) => ({ name, canaries: [{ name, args }] })),
		);
		expect(steps.filter(({ name }) => name.includes(", shard "))).toHaveLength(35);
		const cases = listCases().map(({ id }) => id);
		const ran = new Map<string, Array<string>>();
		for (const { args } of steps) {
			const { names, shard } = parseArguments(args.split(" "));
			for (const { id } of selectCanaries(names)) {
				ran.set(id, [...(ran.get(id) ?? []), ...shardCases(cases, shard)]);
			}
		}
		expect([...ran.keys()].toSorted()).toEqual(CANARIES.map(({ id }) => id).toSorted());
		for (const [id, judged] of ran) {
			expect(judged.toSorted(), id).toEqual(cases.toSorted());
		}
	});

	// A shard's node projects run every case, whichever shard it is (ADR-0052).
	it("runs a canary's node projects in one step of a run", () => {
		for (const [event, turns] of [
			["schedule", [0]],
			["merge_group", [0, 1, 2, 3]],
		] as const) {
			for (const turn of turns) {
				for (const { canaries, projects } of CANARY_ENTRIES) {
					const own = allSteps(event, turn).filter((step) => step.canaries === canaries);
					const skipping = own.filter(({ args }) => parseArguments(args.split(" ")).skipNode);
					expect(skipping.length, `${event} ${turn}: ${canaries}`).toBe(
						projects === "both" ? own.length - 1 : 0,
					);
				}
			}
		}
	});

	it("runs only the entries it is asked for, and refuses a name that is none", () => {
		const { page, node } = canaryJobs("workflow_dispatch", 7, ["L8", "L1"]);
		expect(page.map(({ name }) => name)).toEqual([1, 2, 3, 4, 5].map((n) => `L8, shard ${n}/5`));
		expect(node.map(({ name }) => name)).toEqual(["L1"]);
		expect(() => canaryJobs("workflow_dispatch", 7, ["L8", "L88"])).toThrow(/no entry "L88"/);
	});

	it("prints each matrix for $GITHUB_OUTPUT, and an empty one as nothing", () => {
		const print = (...args: Array<string>) => {
			const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], {
				encoding: "utf8",
			});
			return { status, stdout, stderr };
		};
		const { page, node } = canaryJobs("merge_group", 7);
		// As the workflow calls it: `--canaries` is empty on every event but a run by hand.
		expect(print("--event", "merge_group", "--turn", "7", "--canaries", "").stdout).toBe(
			`matrix=${JSON.stringify({ include: page })}\nnode-matrix=${JSON.stringify({ include: node })}\n`,
		);
		expect(print("--event", "workflow_dispatch", "--canaries", "L11, L7").stdout).toMatch(
			/^matrix=\{"include":\[.*"L7, shard 1\/3".*"L11, shard 2\/2".*\]\}\nnode-matrix=\n$/,
		);
		for (const args of [
			["--event", "push", "--turn", "7"],
			["--event", "merge_group", "--turn", "x"],
			[],
		]) {
			const { status, stdout } = print(...args);
			expect(status, args.join(" ")).toBe(1);
			expect(stdout).toBe("");
		}
	});

	it("imports Node's builtins alone, since the jobs that run it install nothing", () => {
		const imports = [
			...readFileSync(SCRIPT, "utf8").matchAll(/^(?:import|export)\b[^;]*?\bfrom "([^"]+)"/gm),
		].map(([, source]) => source!);
		expect(imports.length).toBeGreaterThan(0);
		for (const source of imports) {
			expect(source).toMatch(/^node:/);
		}
	});
});
