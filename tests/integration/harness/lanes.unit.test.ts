// How `scripts/run.ts` splits a run into processes (ADR-0159): the reference job, the node job and
// one lane per target, from the run's selection and mode.
import { execFileSync } from "node:child_process";

import type { HarnessMode } from "@unframework.dev/testing/node";
import { describe, expect, it } from "vitest";

import {
	DEFAULT_LANES,
	LANE_ORDER,
	laneCount,
	lanePages,
	referenceJobPages,
	scheduledRun,
	scheduleRun,
	scopeSchedule,
	withoutProjectOptions,
} from "../scripts/lanes.ts";
import type { Job, RunInput, Schedule } from "../scripts/lanes.ts";
import { ROOT } from "./paths.ts";
import { projectNames } from "./projects.ts";
import { selectTargets } from "./targets.ts";

const TARGETS = selectTargets(undefined);
const live: RunInput["mode"] = { update: false, pixels: "live", browser: "chromium" };
const baseline: RunInput["mode"] = { update: false, pixels: "baseline", browser: "chromium" };
const update: RunInput["mode"] = { update: true, pixels: "live", browser: "chromium" };
/** A corpus with one case that names its own reference (ADR-0057), as `semantics/listbox` does. */
const cases = { "basics/hello": {}, "semantics/listbox": { reference: "react" } };
const RUN_ID = "kx1-123";

function schedule(
	args: Array<string> = [],
	{
		env = {},
		mode = live,
	}: {
		env?: Record<string, string>;
		mode?: Pick<HarnessMode, "update" | "pixels" | "browser">;
	} = {},
): Extract<Schedule, { kind: "lanes" }> {
	const result = scheduleRun({ args, env, mode, cases, runId: RUN_ID });
	if (result.kind !== "lanes") {
		throw new Error("expected lanes");
	}
	return result;
}

const lane = (result: Extract<Schedule, { kind: "lanes" }>, name: string): Job => {
	const found = result.lanes.find((each) => each.name === name);
	if (!found) {
		throw new Error(`no lane ${name}`);
	}
	return found;
};

describe("scheduleRun", () => {
	it("runs a full live run as the reference job, the node job and one lane per target", () => {
		const result = schedule();
		expect(result.reference?.projects).toEqual(["browser:react", "browser:vue"]);
		// The harness keeps a target UF_TARGETS leaves out to the cases that name it.
		expect(result.reference?.env).toEqual({
			UF_RUN_ID: RUN_ID,
			UF_TARGETS: TARGETS.filter((target) => target !== "react").join(","),
		});
		expect(result.node?.projects).toEqual(["compile", "harness"]);
		expect(result.lanes.map((each) => each.name)).toEqual(LANE_ORDER);
		expect(lane(result, "svelte").projects).toEqual([
			"toolchain:svelte",
			"ssr:svelte",
			"browser:svelte",
			"hydrate:svelte",
		]);
		expect(lane(result, "svelte").env).toEqual({
			UF_RUN_ID: RUN_ID,
			UF_RUN_REFERENCES: "react,vue",
		});
		expect(result.pool).toBe(DEFAULT_LANES);
		// Every project once, in some job: the summary requires each one.
		expect(result.projects.toSorted()).toEqual(projectNames(TARGETS).toSorted());
		const jobs = [result.reference!, result.node!, ...result.lanes];
		expect(jobs.flatMap((job) => job.projects).toSorted()).toEqual(
			[...projectNames(TARGETS), "browser:react"].toSorted(),
		);
	});

	it("leaves the reference's browser project out of Vue's lane", () => {
		expect(lane(schedule(), "vue").projects).toEqual(["toolchain:vue", "ssr:vue", "hydrate:vue"]);
	});

	it("runs a case reference's whole browser project in its lane, after its cases ran first", () => {
		expect(lane(schedule(), "react").projects).toEqual([
			"toolchain:react",
			"ssr:react",
			"browser:react",
			"hydrate:react",
		]);
	});

	it("starts the lanes at once with baseline pixels, which compare with no capture", () => {
		const result = schedule([], { mode: baseline });
		expect(result.reference).toBeUndefined();
		expect(result.node?.projects).toEqual(["compile", "harness"]);
		expect(lane(result, "vue").projects).toContain("browser:vue");
		expect(lane(result, "vue").env).toEqual({ UF_RUN_ID: RUN_ID });
	});

	it("runs an update run's writers first, as groupOrder's update groups order them", () => {
		const result = schedule([], { mode: update });
		expect(result.node).toBeUndefined();
		expect(result.reference?.projects).toEqual([
			"compile",
			"harness",
			...TARGETS.map((target) => `toolchain:${target}`),
			"ssr:react",
			"ssr:vue",
			"browser:react",
			"browser:vue",
		]);
		expect(result.reference?.env).toEqual({ UF_RUN_ID: RUN_ID });
		// It keeps the page count update runs always had.
		expect(result.reference?.args.some((arg) => arg.startsWith("--maxWorkers"))).toBe(false);
		expect(lane(result, "react").projects).toEqual(["hydrate:react"]);
		expect(lane(result, "svelte").projects).toEqual([
			"ssr:svelte",
			"browser:svelte",
			"hydrate:svelte",
		]);
	});

	it("runs a case reference UF_TARGETS leaves out in the reference job alone", () => {
		const result = schedule([], { env: { UF_TARGETS: "vue,svelte" } });
		expect(result.reference?.projects).toEqual(["browser:vue", "ssr:react", "browser:react"]);
		expect(result.reference?.env).toEqual({ UF_RUN_ID: RUN_ID });
		expect(result.lanes.map((each) => each.name)).toEqual(["svelte", "vue"]);
	});

	it("keeps a run of one target's projects one process, as before", () => {
		for (const args of [
			["--project", "compile"],
			["--project", "ssr:svelte"],
			["--project", "*:angular"],
			["--project", "browser:react", "cases/state/counter"],
		]) {
			expect(scheduleRun({ args, env: {}, mode: live, cases, runId: RUN_ID })).toEqual({
				kind: "single",
			});
		}
		expect(
			scheduleRun({ args: [], env: { UF_TARGETS: "vue" }, mode: live, cases, runId: RUN_ID }),
		).toEqual({ kind: "single" });
	});

	it("selects projects as Vitest does, wildcards and negations included", () => {
		const result = schedule(["--project", "browser:*", "-p", "!browser:astro"]);
		expect(result.node).toBeUndefined();
		expect(result.reference?.projects).toEqual(["browser:react", "browser:vue"]);
		expect(result.lanes.map((each) => each.name)).toEqual(
			LANE_ORDER.filter((target) => target !== "vue" && target !== "astro"),
		);
		expect(result.projects).not.toContain("browser:astro");
	});

	it("passes every other argument to every job, a caller's --maxWorkers instead of its own", () => {
		const result = schedule(["--project=browser:*", "-t", "state/counter", "cases/state"]);
		expect(lane(result, "svelte").args).toEqual([
			"--project",
			"browser:svelte",
			"-t",
			"state/counter",
			"cases/state",
			`--maxWorkers=${lanePages(DEFAULT_LANES)}`,
			"--passWithNoTests",
		]);
		expect(result.reference?.args).toContain(`--maxWorkers=${referenceJobPages(DEFAULT_LANES)}`);
		const own = schedule(["--maxWorkers=2", "--passWithNoTests"]);
		for (const job of [own.reference!, own.node!, ...own.lanes]) {
			expect(job.args.filter((arg) => arg.startsWith("--maxWorkers"))).toEqual(["--maxWorkers=2"]);
			expect(job.args.filter((arg) => arg === "--passWithNoTests")).toHaveLength(1);
		}
		const fromEnv = schedule([], { env: { VITEST_MAX_WORKERS: "2" } });
		expect(lane(fromEnv, "svelte").args.some((arg) => arg.startsWith("--maxWorkers"))).toBe(false);
	});

	it("takes the lane count from UF_LANES, and sizes each lane's pages from it", () => {
		const result = schedule([], { env: { UF_LANES: "2" } });
		expect(result.pool).toBe(2);
		expect(lane(result, "svelte").args).toContain("--maxWorkers=4");
		expect(result.reference?.args).toContain("--maxWorkers=8");
		expect(lane(schedule([], { env: { UF_LANES: "3" } }), "svelte").args).toContain(
			"--maxWorkers=6",
		);
	});

	it("runs one lane at a time outside Chromium, one browser project at a time (ADR-0081)", () => {
		const firefox = { ...live, browser: "firefox" as const };
		expect(schedule(["--project", "browser:*"], { mode: firefox }).pool).toBe(1);
		expect(
			schedule(["--project", "browser:*"], { mode: firefox, env: { UF_LANES: "2" } }).pool,
		).toBe(2);
	});
});

describe("scopeSchedule", () => {
	const REASON = "only react changed since HEAD (012345678)";

	it("keeps the node job, the reference job and the kept lanes, and reports each other lane", () => {
		const full = schedule();
		const result = scopeSchedule(full, ["react"], REASON);
		expect(result.node).toEqual(full.node);
		expect(result.reference).toEqual(full.reference);
		expect(result.pool).toBe(full.pool);
		expect(result.lanes).toEqual([lane(full, "react")]);
		expect(result.notRun).toEqual(
			LANE_ORDER.filter((name) => name !== "react").map((name) => ({
				lane: name,
				projects: lane(full, name).projects,
				reason: REASON,
			})),
		);
		// The summary requires exactly what the started jobs run.
		const started = [full.reference!, full.node!, ...result.lanes].flatMap((job) => job.projects);
		expect(result.projects.toSorted()).toEqual([...new Set(started)].toSorted());
		// Every project of the full run either runs or is in a lane reported as not run.
		expect(
			[...result.projects, ...result.notRun.flatMap((each) => each.projects)].toSorted(),
		).toEqual([...new Set([...full.projects, "browser:react"])].toSorted());
	});

	it("still requires a case reference's browser project the reference job runs, its lane dropped", () => {
		const result = scopeSchedule(schedule(), ["svelte"], REASON);
		expect(result.notRun.map((each) => each.lane)).toContain("react");
		expect(result.projects).toContain("browser:react");
		expect(result.projects).not.toContain("toolchain:react");
	});

	it("keeps two lanes for two targets, and every lane when it keeps them all", () => {
		const full = schedule();
		expect(scopeSchedule(full, ["vue", "react"], REASON).lanes.map((each) => each.name)).toEqual([
			"react",
			"vue",
		]);
		const all = scopeSchedule(full, LANE_ORDER, REASON);
		expect(all).toEqual(full);
		expect(all.notRun).toEqual([]);
	});

	it("leaves a schedule with no lanes to start as the node and reference jobs alone", () => {
		const result = scopeSchedule(schedule(), [], REASON);
		expect(result.lanes).toEqual([]);
		expect(result.notRun).toHaveLength(LANE_ORDER.length);
		expect(result.projects.toSorted()).toEqual(
			["browser:react", "browser:vue", "compile", "harness"].toSorted(),
		);
	});
});

describe("laneCount", () => {
	it("refuses a count that is no whole number of lanes", () => {
		for (const value of ["0", "-1", "1.5", "two", "3 lanes"]) {
			expect(() => laneCount({ UF_LANES: value }, "chromium")).toThrow(
				`UF_LANES must be a whole number of lanes, 1 or more, not "${value}"`,
			);
		}
		expect(laneCount({ UF_LANES: " 4 " }, "chromium")).toBe(4);
		expect(laneCount({ UF_LANES: "" }, "chromium")).toBe(DEFAULT_LANES);
	});
});

describe("lanePages", () => {
	it("gives 6 pages a lane with 3 lanes and 4 with 2, as measured, up to Vitest's cap", () => {
		expect([1, 2, 3, 8].map(lanePages)).toEqual([2, 4, 6, 12]);
		expect([1, 2, 3, 8].map(referenceJobPages)).toEqual([2, 8, 18, 28]);
	});
});

describe("withoutProjectOptions", () => {
	it("drops each spelling of --project and keeps everything else", () => {
		expect(
			withoutProjectOptions([
				"--project",
				"compile",
				"--project=ssr:*",
				"-p",
				"harness",
				"-t",
				"x",
				"cases/a",
			]),
		).toEqual(["-t", "x", "cases/a"]);
	});
});

describe("scheduledRun", () => {
	it("gives a lane's harness the scheduler's run id and the reference projects", () => {
		expect(scheduledRun({ UF_RUN_ID: RUN_ID, UF_RUN_REFERENCES: "react,vue" })).toEqual({
			runId: RUN_ID,
			referenceProjects: { react: "browser:react", vue: "browser:vue" },
		});
		expect(scheduledRun({})).toEqual({});
	});
});

describe("UF_LANES", () => {
	it("has one reader, in scripts/lanes.ts", () => {
		// Every read of the environment variable in the harness's TypeScript.
		const readers = execFileSync(
			"git",
			["grep", "-lE", String.raw`env(\.UF_LANES|\[(LANES_ENV|"UF_LANES")\])`, "--", "*.ts"],
			{ cwd: ROOT, encoding: "utf8" },
		)
			.trim()
			.split("\n")
			.filter((file) => !file.endsWith(".unit.test.ts"));
		expect(readers).toEqual(["scripts/lanes.ts"]);
	});
});
