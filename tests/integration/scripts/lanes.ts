// How `scripts/run.ts` splits a run into processes (ADR-0160). One Vitest process holding every
// project made its main process the limit once pages stopped waiting for frames (UXF-1643's
// research, Q5). So a run of several targets is:
//
//   the reference job  the reference's browser project, then each case reference's on its own
//                      cases (ADR-0057), so every follower has their captures on disk; in an
//                      update run also `compile`, the toolchains and those targets' ssr projects,
//                      as `groupOrder`'s update groups order them
//   the node job       `compile`, `harness` (and `bench`) beside it, outside update runs
//   lanes              one process per target, from a pool of UF_LANES, started once the
//                      reference job ends: that target's toolchain, ssr, browser and hydrate
//                      projects, hydrate after its own browser project (ADR-0162)
//
// With baseline pixels nothing compares with the reference's capture, so there is no reference
// job and the lanes start at once. A run of one target's projects is one process, as before.
// Pure functions: `run.ts` starts the processes.
import type { CaseConfig, HarnessMode } from "@unframework.dev/testing/node";

import {
	callerWorkers,
	isSelected,
	MAX_PAGES_PER_PROJECT,
	MAX_REFERENCE_PAGES,
	projectEntries,
	projectPatterns,
	referencesOnly,
} from "../harness/projects.ts";
import type { ProjectEntry } from "../harness/projects.ts";
import { REFERENCE, selectTargets } from "../harness/targets.ts";

/** The lane count: how many target processes run at once. */
export const LANES_ENV = "UF_LANES";
/** The scheduler's run id, which every process of the run takes (`createHarnessRun`). */
export const RUN_ID_ENV = "UF_RUN_ID";
/** The targets whose browser project the reference job holds, for the lanes (ADR-0164). */
export const RUN_REFERENCES_ENV = "UF_RUN_REFERENCES";

/**
 * The lanes at once in Chromium: the count measured best on the shared Mac, 279 s against 413 s
 * with 2 (UXF-1643's research, Q7). Another engine takes 1, one browser project at a time
 * (ADR-0081).
 */
export const DEFAULT_LANES = 3;

/** The pages each lane opens per lane of the pool: 6 with 3 lanes, 4 with 2, as measured (ADR-0161). */
export const PAGES_PER_LANE = 2;

/**
 * The targets slowest first, as measured (UXF-1643's research, Q7): Angular took 234 s where the
 * next took 84 s, so it starts first and never last.
 */
export const LANE_ORDER: ReadonlyArray<string> = [
	"angular",
	"react",
	"svelte",
	"solid",
	"solid2",
	"qwik",
	"astro",
	"vue",
];

/** One Vitest process of a run. */
export interface Job {
	/** What the scheduler's lines call it: `reference`, `node`, or the lane's target. */
	name: string;
	/** The projects it runs, each by name. */
	projects: Array<string>;
	/** Its Vitest arguments, the `--project` options first. */
	args: Array<string>;
	/** What it adds to the run's environment. */
	env: Record<string, string>;
}

/** How a run splits into processes. */
export type Schedule =
	| {
			/** One process, the caller's arguments as given, as before. */
			kind: "single";
	  }
	| {
			kind: "lanes";
			/** The reference's projects: the lanes start once it ends. */
			reference: Job | undefined;
			/** Starts with the reference job, and nothing waits for it. */
			node: Job | undefined;
			/** One per target, slowest first. */
			lanes: Array<Job>;
			/** How many lanes run at once. */
			pool: number;
			/** Every project the run starts, each in one job: the summary requires them. */
			projects: Array<string>;
			/** What a scoped local run left out (ADR-0167, ADR-0177), each with its projects and why. */
			notRun: Array<NotRun>;
	  };

/** What a scoped run left out: a job, or every case but some of a job's page projects. */
export interface NotRun {
	/** The job's name: a lane's target, or `reference`. */
	lane: string;
	/** The projects left out, or with `cases` the page projects that ran on those cases alone. */
	projects: Array<string>;
	reason: string;
	/** The only cases the projects ran (ADR-0177). Without it, they did not run at all. */
	cases?: Array<string>;
}

/** What {@link scheduleRun} reads. */
export interface RunInput {
	/** Vitest's arguments, without `--update`. */
	args: ReadonlyArray<string>;
	env: Readonly<Record<string, string | undefined>>;
	mode: Pick<HarnessMode, "update" | "pixels" | "browser">;
	/** Every case's `case.json`, by id: the cases that name their own reference. */
	cases: Readonly<Record<string, CaseConfig>>;
	/** The run's id, which every job takes. */
	runId: string;
}

/** The lane count UF_LANES sets: DEFAULT_LANES in Chromium, 1 in another engine. */
export function laneCount(
	env: Readonly<Record<string, string | undefined>>,
	browser: HarnessMode["browser"],
): number {
	const value = env[LANES_ENV]?.trim();
	if (!value) {
		return browser === undefined || browser === "chromium" ? DEFAULT_LANES : 1;
	}
	if (!/^\d+$/.test(value) || Number(value) < 1) {
		throw new Error(
			`[uf] ${LANES_ENV} must be a whole number of lanes, 1 or more, not "${value}".`,
		);
	}
	return Number(value);
}

/**
 * The pages each lane opens (`--maxWorkers`, which sizes its node pools too): PAGES_PER_LANE for
 * each lane of the pool, so fewer lanes hold less memory twice over, up to Vitest's own cap.
 */
export function lanePages(lanes: number): number {
	return Math.min(MAX_PAGES_PER_PROJECT, PAGES_PER_LANE * lanes);
}

/**
 * The pages of the reference job: it runs while the lanes wait, so it takes what the pool's
 * lanes would hold, up to the most measured to help (ADR-0092).
 */
export function referenceJobPages(lanes: number): number {
	return Math.min(MAX_REFERENCE_PAGES, lanes * lanePages(lanes));
}

/** Splits a run into its processes. */
export function scheduleRun(input: RunInput): Schedule {
	const { args, env, mode, cases } = input;
	const patterns = projectPatterns(args);
	const targets = selectTargets(env.UF_TARGETS);
	const only = referencesOnly(cases, targets, env.UF_REFERENCE_PASS === "1");
	const selected = projectEntries({
		targets,
		projectFilter: patterns,
		referencesOnly: only,
	}).filter((entry) => isSelected(entry.name, patterns));
	const runTargets: ReadonlyArray<string> = targets;
	// A case reference the run leaves out of UF_TARGETS runs on its own cases alone, in the job
	// that runs its reference's work, never in a lane of its own.
	const extra = (entry: ProjectEntry) =>
		entry.target !== undefined && !runTargets.includes(entry.target);
	const laneTargets = [
		...new Set(
			selected.flatMap((entry) =>
				entry.target === undefined || extra(entry) ? [] : [entry.target],
			),
		),
	];
	if (laneTargets.length < 2) {
		return { kind: "single" };
	}

	const pool = laneCount(env, mode.browser);
	const rest = withoutProjectOptions(args);
	const named = new Set(
		Object.values(cases).flatMap((config) =>
			config.reference && config.reference !== REFERENCE ? [config.reference] : [],
		),
	);
	const node = selected.filter((entry) => entry.target === undefined);

	// The reference, or a target some case names as its own (ADR-0057).
	const writes = (entry: ProjectEntry) =>
		entry.target !== undefined && (entry.target === REFERENCE || named.has(entry.target));
	let referenceEntries: Array<ProjectEntry> = [];
	// A case reference in UF_TARGETS whose browser project the reference job runs on its cases.
	const restricted = new Set<string>();
	if (mode.update) {
		// `groupOrder`'s update groups: compile writes the goldens the toolchains read, and the
		// reference and the case references write the shared expectations every follower reads.
		referenceEntries = selected.filter(
			(entry) =>
				entry.target === undefined ||
				entry.kind === "toolchain" ||
				((entry.kind === "ssr" || entry.kind === "browser") && writes(entry)) ||
				extra(entry),
		);
	} else if (mode.pixels === "live") {
		referenceEntries = selected.filter(
			(entry) => (entry.kind === "browser" && writes(entry)) || extra(entry),
		);
		for (const { target } of referenceEntries) {
			if (target !== undefined && target !== REFERENCE && runTargets.includes(target)) {
				restricted.add(target);
			}
		}
	}

	const inReference = new Set(referenceEntries.map((entry) => entry.name));
	const pages = lanePages(pool);
	const ownWorkers = callerWorkers(args, env);
	const runEnv = { [RUN_ID_ENV]: input.runId };
	const job = (
		name: string,
		entries: ReadonlyArray<ProjectEntry>,
		more: Record<string, string>,
		workers?: number,
	): Job => {
		const projects = entries.map((entry) => entry.name);
		return {
			name,
			projects,
			args: [
				...projects.flatMap((project) => ["--project", project]),
				...rest,
				...(ownWorkers || workers === undefined ? [] : [`--maxWorkers=${workers}`]),
				// A lane may hold no file a path filter names, as a project in one process could.
				...(rest.includes("--passWithNoTests") ? [] : ["--passWithNoTests"]),
			],
			env: { ...runEnv, ...more },
		};
	};

	const reference = referenceEntries.length
		? job(
				"reference",
				referenceEntries,
				// The harness keeps a target UF_TARGETS leaves out to the cases that name it.
				restricted.size
					? { UF_TARGETS: targets.filter((target) => !restricted.has(target)).join(",") }
					: {},
				mode.update ? undefined : referenceJobPages(pool),
			)
		: undefined;
	const referenceTargets = [
		...new Set(
			referenceEntries.flatMap((entry) =>
				entry.kind === "browser" && entry.target !== undefined ? [entry.target] : [],
			),
		),
	];
	const laneEnv: Record<string, string> = referenceTargets.length
		? { [RUN_REFERENCES_ENV]: referenceTargets.join(",") }
		: {};
	const lanes = laneTargets
		.map((target) => ({
			target,
			entries: selected.filter(
				(entry) =>
					entry.target === target &&
					// A case reference's lane runs its whole browser project again: the reference job
					// ran it on its cases alone, and the lane's matrix supersedes that one.
					(!inReference.has(entry.name) || restricted.has(target)),
			),
		}))
		.filter((lane) => lane.entries.length)
		.sort((a, b) => rank(a.target) - rank(b.target))
		.map((lane) => job(lane.target, lane.entries, laneEnv, pages));
	return {
		kind: "lanes",
		reference,
		node: !mode.update && node.length ? job("node", node, {}) : undefined,
		lanes,
		pool,
		projects: selected.map((entry) => entry.name),
		notRun: [],
	};
}

/** A project whose spec files sit in the cases' folders, so a path filter can name its cases. */
const PAGE_PROJECT = /^(?:browser|hydrate):/;
/** The path filter that keeps a lane's `toolchain` and `ssr` projects, whose files sit there. */
const HARNESS_FILTER = "harness/";

/**
 * The path filters that run a lane's page projects on these cases alone, and its `toolchain` and
 * `ssr` projects whole (ADR-0177).
 */
export function laneFilters(cases: ReadonlyArray<string>): Array<string> {
	return [HARNESS_FILTER, ...cases.map(caseFilter)];
}

/** The path filter of one case's spec files. */
function caseFilter(id: string): string {
	return `cases/${id}/`;
}

/**
 * The schedule scoped to the cases in `keep`, by lane (ADR-0167, ADR-0177). A lane with cases keeps
 * its `toolchain` and `ssr` projects whole and runs its page projects on those cases alone. A lane
 * without any is left out. The reference job runs the cases of every kept lane, so a follower's L10
 * still finds the reference's captures on disk, and is left out when no lane is kept. The node job
 * stays whole. `notRun` lists each job left out and each one that ran on some cases only, with
 * `reason`, and the projects left out leave `projects`.
 */
export function scopeSchedule(
	schedule: Extract<Schedule, { kind: "lanes" }>,
	keep: Readonly<Record<string, ReadonlyArray<string>>>,
	reason: string,
): Extract<Schedule, { kind: "lanes" }> {
	const kept = schedule.lanes.filter((lane) => keep[lane.name]?.length);
	const dropped = schedule.lanes.filter((lane) => !kept.includes(lane));
	const reference = kept.length ? schedule.reference : undefined;
	const union = [...new Set(kept.flatMap((lane) => keep[lane.name]!))].toSorted();
	const onCases = (job: Job, filters: Array<string>): Job => ({
		...job,
		args: [...job.args, ...filters],
	});
	const partly = (job: Job, cases: ReadonlyArray<string>): NotRun => ({
		lane: job.name,
		projects: job.projects.filter((project) => PAGE_PROJECT.test(project)),
		reason,
		cases: [...cases],
	});
	const left = [...dropped, ...(schedule.reference && !reference ? [schedule.reference] : [])];
	const running = new Set(
		[reference, schedule.node, ...kept].flatMap((job) => job?.projects ?? []),
	);
	return {
		...schedule,
		reference: reference && onCases(reference, union.map(caseFilter)),
		lanes: kept.map((lane) => onCases(lane, laneFilters(keep[lane.name]!))),
		projects: schedule.projects.filter((project) => running.has(project)),
		notRun: [
			...schedule.notRun,
			...left.map((job) => ({ lane: job.name, projects: job.projects, reason })),
			...(reference ? [partly(reference, union)] : []),
			...kept.map((lane) => partly(lane, keep[lane.name]!)),
		],
	};
}

/** A target's place in LANE_ORDER; one it does not list runs after those it does. */
function rank(target: string): number {
	const index = LANE_ORDER.indexOf(target);
	return index === -1 ? LANE_ORDER.length : index;
}

/** The arguments without their `--project` (`-p`) options, in each spelling Vitest accepts. */
export function withoutProjectOptions(args: ReadonlyArray<string>): Array<string> {
	const kept: Array<string> = [];
	for (let index = 0; index < args.length; index += 1) {
		const option = /^(?:--project|-p)(=.*)?$/s.exec(args[index]!);
		if (!option) {
			kept.push(args[index]!);
		} else if (option[1] === undefined) {
			index += 1;
		}
	}
	return kept;
}

/** The run's id and the reference projects a lane's harness takes from its environment. */
export function scheduledRun(env: Readonly<Record<string, string | undefined>>): {
	runId?: string;
	referenceProjects?: Record<string, string>;
} {
	const runId = env[RUN_ID_ENV]?.trim();
	const references = env[RUN_REFERENCES_ENV]
		?.split(",")
		.map((name) => name.trim())
		.filter(Boolean);
	return {
		...(runId ? { runId } : {}),
		...(references?.length
			? {
					referenceProjects: Object.fromEntries(
						references.map((target) => [target, `browser:${target}`]),
					),
				}
			: {}),
	};
}
