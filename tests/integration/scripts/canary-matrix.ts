// The canary jobs of a run (plan §7.7, ADR-0188, ADR-0192): ci.yml's `changes` job and nightly.yml's `matrix`
// job run this with `--event <name>`, and it prints the matrices of the two canary jobs for
// $GITHUB_OUTPUT: `matrix=<json>`, the canaries that run a page, whose job has the Playwright
// container, and `node-matrix=<json>`, the others, whose job has none. A matrix with no entry
// prints as empty, since GitHub refuses one, and its job is skipped.
//
//   --event pull_request --turn 7   one shard of each sharded canary: shard `turn mod n + 1`, and the
//                                   canaries packed into eight jobs
//   --event schedule                every shard of every canary, each in a job of its own
//   --canaries "L8 L11"             only these entries of the list
//
// It imports Node's builtins alone, because the jobs that run it install nothing.
import { parseArgs } from "node:util";

/** One entry of the list: a canary run, or `shards` of them. */
export interface CanaryEntry {
	/** What `pnpm test:canaries` takes: a layer, or a canary's id. */
	canaries: string;
	/** The parts its cases are split into, for a canary whose specs run in a page (ADR-0052). */
	shards?: number;
	/**
	 * The projects its canaries run: node ones, ones in a page, or both. canary-matrix.unit.test.ts
	 * holds each to `canaryProjects` (harness/canaries.ts), which can't load with nothing installed.
	 */
	projects: "node" | "page" | "both";
	/** What a run of it takes in CI, one shard where it has shards: the median of ten runs or so. */
	seconds: number;
}

/**
 * Every canary, by layer or by id. A canary has an entry of its own where its layer has two that
 * run in a page or that outgrow the step's ten minutes. When a shard nears the ten, its count goes
 * up, and the limit doesn't (ADR-0052, ADR-0115, ADR-0185).
 */
export const CANARY_ENTRIES: ReadonlyArray<CanaryEntry> = [
	{ canaries: "L1", projects: "node", seconds: 139 },
	{ canaries: "L2", projects: "node", seconds: 263 },
	{ canaries: "L3", projects: "node", seconds: 69 },
	{ canaries: "L4", projects: "node", seconds: 138 },
	{ canaries: "L5", projects: "node", seconds: 146 },
	{ canaries: "L6-wrong-text", projects: "node", seconds: 145 },
	{ canaries: "L6-golden-guard", projects: "both", seconds: 369 },
	{ canaries: "L7", shards: 3, projects: "page", seconds: 320 },
	{ canaries: "L8", shards: 5, projects: "page", seconds: 319 },
	{ canaries: "L9-unwired-handler", shards: 2, projects: "page", seconds: 419 },
	{ canaries: "L9-rerender-text", shards: 3, projects: "page", seconds: 288 },
	{ canaries: "L10-root-hidden", shards: 3, projects: "page", seconds: 425 },
	{ canaries: "L10-root-inverted", shards: 3, projects: "page", seconds: 273 },
	{ canaries: "L10-stylesheet-rule-dropped", shards: 2, projects: "page", seconds: 400 },
	{ canaries: "L11", shards: 2, projects: "page", seconds: 431 },
	{ canaries: "L12-client-text", shards: 2, projects: "page", seconds: 290 },
	{ canaries: "L12-unwired-listener", shards: 2, projects: "page", seconds: 285 },
	{ canaries: "L13-console-warn", shards: 4, projects: "both", seconds: 390 },
	{ canaries: "L13-qwik-handler-throws", shards: 2, projects: "page", seconds: 105 },
	{ canaries: "L14-map-shifted", projects: "node", seconds: 62 },
	{ canaries: "L14-ssr-map-shifted", projects: "node", seconds: 127 },
	{ canaries: "L14-browser-map-shifted", shards: 2, projects: "page", seconds: 330 },
	{ canaries: "L15", projects: "node", seconds: 100 },
];

/** One run of an entry: a step of a canary job. */
export interface CanaryStep {
	/** What the step's name shows: `L8, shard 3/5`. */
	name: string;
	/** The entry's `canaries`. */
	canaries: string;
	/** The arguments `pnpm test:canaries` takes. */
	args: string;
	seconds: number;
}

/** One canary job: an entry of a workflow's `matrix.include`. */
export interface CanaryJob {
	/** What the job's name shows: its steps' names. */
	name: string;
	canaries: Array<Pick<CanaryStep, "name" | "args">>;
}

/** What a run's canaries are split into, by the workflow job that runs them. */
export interface ByJob<T> {
	/** They run in a page, so they need the container's browsers. */
	page: Array<T>;
	node: Array<T>;
}

/**
 * The jobs a sample is packed into, and the canaries each can hold: the `Canary` steps ci.yml gives
 * the job (ADR-0192). Each job has twenty minutes.
 */
export const SAMPLE_JOBS: Readonly<
	Record<keyof ByJob<unknown>, Readonly<{ jobs: number; steps: number }>>
> = {
	page: { jobs: 6, steps: 3 },
	node: { jobs: 2, steps: 5 },
};

/**
 * The shard, from 1 to `count`, that a turn runs. Turns in a row run each shard once, and the same
 * turn runs the same one, so a run that is run again can't pass on another shard (ADR-0188).
 */
export function shardOfTurn(turn: number, count: number): number {
	return (turn % count) + 1;
}

/** Whether a run on this event is a sample. An event with no rule throws, rather than guess (P2). */
function isSample(event: string): boolean {
	switch (event) {
		case "pull_request":
		case "merge_group":
			return true;
		case "workflow_dispatch":
		case "schedule":
			return false;
		default:
			throw new Error(`canary-matrix.ts: no rule for the event ${JSON.stringify(event)}.`);
	}
}

/** The entries `names` lists, or all of them for none. An unknown name throws (P2). */
function selectEntries(names: ReadonlyArray<string>): ReadonlyArray<CanaryEntry> {
	const unknown = names.filter((name) => !CANARY_ENTRIES.some(({ canaries }) => canaries === name));
	if (unknown.length) {
		throw new Error(
			`canary-matrix.ts: no entry ${unknown.map((name) => JSON.stringify(name)).join(", ")}. The entries are: ${CANARY_ENTRIES.map(({ canaries }) => canaries).join(", ")}.`,
		);
	}
	return names.length
		? CANARY_ENTRIES.filter(({ canaries }) => names.includes(canaries))
		: CANARY_ENTRIES;
}

/**
 * The canaries of a run, from its event, its turn (`github.run_number`) and the entries it is
 * asked for. A pull request and the merge queue run one shard of each sharded canary, and a run by
 * hand and the nightly run them all. A canary's node projects read every case in one step, so where
 * a run has several shards of it, the first runs them and the others skip them.
 */
export function canarySteps(
	event: string,
	turn: number | undefined,
	names: ReadonlyArray<string> = [],
): ByJob<CanaryStep> {
	const sample = isSample(event);
	if (sample && turn === undefined) {
		throw new Error(`canary-matrix.ts: the event ${event} runs a sample, which needs --turn.`);
	}
	const steps: ByJob<CanaryStep> = { page: [], node: [] };
	for (const { canaries, shards, projects, seconds } of selectEntries(names)) {
		const job = projects === "node" ? steps.node : steps.page;
		if (shards === undefined) {
			job.push({ name: canaries, canaries, args: canaries, seconds });
			continue;
		}
		const indexes = sample
			? [shardOfTurn(turn!, shards)]
			: Array.from({ length: shards }, (_, index) => index + 1);
		for (const [position, index] of indexes.entries()) {
			const skipNode = projects === "both" && position > 0;
			job.push({
				name: `${canaries}, shard ${index}/${shards}`,
				canaries,
				args: `${canaries} --shard ${index}/${shards}${skipNode ? " --skip-node" : ""}`,
				seconds,
			});
		}
	}
	return steps;
}

/** What a job's steps take, one after another. */
function secondsOf(job: ReadonlyArray<CanaryStep>): number {
	return job.reduce((sum, { seconds }) => sum + seconds, 0);
}

/**
 * Packs steps into at most `jobs` jobs of at most `steps` each: the longest first, each into the
 * shortest job with room. Then the longest job swaps a step with another for as long as that
 * shortens the longer of the two. Steps that don't fit throw, rather than drop one (P2).
 */
export function packSteps(
	steps: ReadonlyArray<CanaryStep>,
	limit: Readonly<{ jobs: number; steps: number }>,
): Array<Array<CanaryStep>> {
	const jobs: Array<Array<CanaryStep>> = Array.from({ length: limit.jobs }, () => []);
	for (const step of steps.toSorted((a, b) => b.seconds - a.seconds)) {
		const [job] = jobs
			.filter(({ length }) => length < limit.steps)
			.toSorted((a, b) => secondsOf(a) - secondsOf(b));
		if (!job) {
			throw new Error(
				`canary-matrix.ts: ${steps.length} canaries don't fit ${limit.jobs} jobs of ${limit.steps} steps.`,
			);
		}
		job.push(step);
	}
	let shortened = true;
	while (shortened) {
		shortened = shortenLongest(jobs);
	}
	return jobs.filter(({ length }) => length > 0);
}

/** Makes the first swap that shortens the longest job, and says whether there was one. */
function shortenLongest(jobs: Array<Array<CanaryStep>>): boolean {
	const [longest, ...others] = jobs.toSorted((a, b) => secondsOf(b) - secondsOf(a));
	for (const other of others) {
		const room = secondsOf(longest!) - secondsOf(other);
		for (const [from, step] of longest!.entries()) {
			for (const [to, swapped] of other.entries()) {
				const moved = step.seconds - swapped.seconds;
				if (moved > 0 && moved < room) {
					longest![from] = swapped;
					other[to] = step;
					return true;
				}
			}
		}
	}
	return false;
}

/** The canary jobs of a run: a sample's canaries packed (ADR-0192), or one canary in each job. */
export function canaryJobs(
	event: string,
	turn: number | undefined,
	names: ReadonlyArray<string> = [],
): ByJob<CanaryJob> {
	const steps = canarySteps(event, turn, names);
	const jobs = (kind: keyof ByJob<unknown>): Array<CanaryJob> =>
		(isSample(event)
			? packSteps(steps[kind], SAMPLE_JOBS[kind])
			: steps[kind].map((step) => [step])
		).map((job) => ({
			name: job.map(({ name }) => name).join(" + "),
			canaries: job.map(({ name, args }) => ({ name, args })),
		}));
	return { page: jobs("page"), node: jobs("node") };
}

/** A matrix as a job output: JSON for `fromJSON`, or empty when it has no entry. */
function matrixOutput(include: ReadonlyArray<CanaryJob>): string {
	return include.length ? JSON.stringify({ include }) : "";
}

/** `--turn`'s value: a whole number from 0. */
function parseTurn(value: string | undefined): number | undefined {
	if (value === undefined) {
		return undefined;
	}
	if (!/^\d+$/.test(value)) {
		throw new Error(`canary-matrix.ts: --turn takes a whole number: ${JSON.stringify(value)}.`);
	}
	return Number(value);
}

if (import.meta.main) {
	const { values } = parseArgs({
		options: {
			event: { type: "string", default: "" },
			turn: { type: "string" },
			canaries: { type: "string", default: "" },
		},
	});
	const names = values.canaries.split(/[\s,]+/).filter(Boolean);
	const { page, node } = canaryJobs(values.event, parseTurn(values.turn), names);
	process.stdout.write(`matrix=${matrixOutput(page)}\nnode-matrix=${matrixOutput(node)}\n`);
}
