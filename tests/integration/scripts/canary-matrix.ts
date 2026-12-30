// The canary jobs of a run (plan §7.7, ADR-0188): ci.yml's `changes` job and nightly.yml's `matrix`
// job run this with `--event <name>`, and it prints the matrices of the two canary jobs for
// $GITHUB_OUTPUT: `matrix=<json>`, the canaries that run a page, whose job has the Playwright
// container, and `node-matrix=<json>`, the others, whose job has none. A matrix with no entry
// prints as empty, since GitHub refuses one, and its job is skipped.
//
//   --event pull_request --turn 7   one shard of each sharded canary: shard `turn mod n + 1`
//   --event schedule                every shard of every canary
//   --canaries "L8 L11"             only these entries of the list
//
// It imports Node's builtins alone, because the jobs that run it install nothing.
import { parseArgs } from "node:util";

/** One entry of the list: a canary job, or `shards` of them. */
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
}

/**
 * Every canary, by layer or by id. A canary has an entry of its own where its layer has two that
 * run in a page or that outgrow the step's ten minutes. When a shard nears the ten, its count goes
 * up, and the limit doesn't (ADR-0052, ADR-0115, ADR-0185).
 */
export const CANARY_ENTRIES: ReadonlyArray<CanaryEntry> = [
	{ canaries: "L1", projects: "node" },
	{ canaries: "L2", projects: "node" },
	{ canaries: "L3", projects: "node" },
	{ canaries: "L4", projects: "node" },
	{ canaries: "L5", projects: "node" },
	{ canaries: "L6-wrong-text", projects: "node" },
	{ canaries: "L6-golden-guard", projects: "both" },
	{ canaries: "L7", shards: 3, projects: "page" },
	{ canaries: "L8", shards: 5, projects: "page" },
	{ canaries: "L9-unwired-handler", shards: 2, projects: "page" },
	{ canaries: "L9-rerender-text", shards: 3, projects: "page" },
	{ canaries: "L10-root-hidden", shards: 3, projects: "page" },
	{ canaries: "L10-root-inverted", shards: 3, projects: "page" },
	{ canaries: "L10-stylesheet-rule-dropped", shards: 2, projects: "page" },
	{ canaries: "L11", shards: 2, projects: "page" },
	{ canaries: "L12-client-text", shards: 2, projects: "page" },
	{ canaries: "L12-unwired-listener", shards: 2, projects: "page" },
	{ canaries: "L13-console-warn", shards: 4, projects: "both" },
	{ canaries: "L13-qwik-handler-throws", shards: 2, projects: "page" },
	{ canaries: "L14-map-shifted", projects: "node" },
	{ canaries: "L14-ssr-map-shifted", projects: "node" },
	{ canaries: "L14-browser-map-shifted", shards: 2, projects: "page" },
	{ canaries: "L15", projects: "node" },
];

/** One canary job: an entry of a workflow's `matrix.include`. */
export interface CanaryJob {
	/** What the job's name shows: `L8, shard 3/5`. */
	name: string;
	/** The entry's `canaries`, for the name of the job's artifact. */
	canaries: string;
	/** The arguments `pnpm test:canaries` takes. */
	args: string;
}

/** The jobs of a run, by the workflow job that runs them. */
export interface CanaryJobs {
	/** Its canaries run in a page, so it needs the container's browsers. */
	page: Array<CanaryJob>;
	node: Array<CanaryJob>;
}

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
 * The canary jobs of a run, from its event, its turn (`github.run_number`) and the entries it is
 * asked for. A pull request and the merge queue run one shard of each sharded canary, and a run by
 * hand and the nightly run them all. A canary's node projects read every case in one job, so where
 * a run has several shards of it, the first runs them and the others skip them.
 */
export function canaryJobs(
	event: string,
	turn: number | undefined,
	names: ReadonlyArray<string> = [],
): CanaryJobs {
	const sample = isSample(event);
	if (sample && turn === undefined) {
		throw new Error(`canary-matrix.ts: the event ${event} runs a sample, which needs --turn.`);
	}
	const jobs: CanaryJobs = { page: [], node: [] };
	for (const { canaries, shards, projects } of selectEntries(names)) {
		const job = projects === "node" ? jobs.node : jobs.page;
		if (shards === undefined) {
			job.push({ name: canaries, canaries, args: canaries });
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
			});
		}
	}
	return jobs;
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
