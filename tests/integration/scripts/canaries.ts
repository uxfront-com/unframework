// `pnpm test:canaries` (plan §7.7): runs each canary against the projects that verify its layer,
// with UF_CANARY=<id>, and fails unless the run failed and the layer caught the canary on every
// case and target it corrupts, in every sub-check the canary names (harness/canary-verdict.ts).
// Each run's parity matrix, the specs it could not load, the specs it started and its log go to
// `.canary/<id>/`; a canary of several Vitest runs keeps each run's matrix and load failures in
// `.canary/<id>/<run>/`, and their logs in one, each after a header line. The log is written as
// Vitest prints, so a run that is stopped leaves it.
//
//   pnpm test:canaries                    every canary
//   pnpm test:canaries L7-wrong-text …    some of them
//   pnpm test:canaries L5 L8              the canaries of some layers (each CI job runs one
//                                         layer or one canary)
//   pnpm test:canaries L8 --shard 1/2     a part of the cases, as CI runs a browser canary
//                                         (ADR-0052)
//   pnpm test:canaries L13 --shard 2/4 --skip-node   without the node projects, which run every
//                                         case whatever the shard, so one shard of a run is
//                                         enough (ADR-0188)
//   pnpm test:canaries L8 --time-limit 570   stop after that many seconds, say which specs had
//                                         not finished, and fail without a verdict, as CI
//                                         does just before its step's limit (ADR-0187)
import type { ChildProcess } from "node:child_process";
import {
	appendFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { basename, join, relative } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { LAYERS } from "@unframework.dev/testing/node";
import type { LayerName, PartialMatrix, ProjectKind } from "@unframework.dev/testing/node";

import {
	canaryCase,
	canaryProjects,
	CANARIES,
	findCanary,
	isPageKind,
} from "../harness/canaries.ts";
import type { Canary, CanaryCase } from "../harness/canaries.ts";
import { judgeCanary } from "../harness/canary-verdict.ts";
import type { CanaryRun, CanaryVerdict } from "../harness/canary-verdict.ts";
import { listCases } from "../harness/cases.ts";
import { LOAD_FAILURES, readLoadFailures } from "../harness/load-failures.ts";
import { CANARY_DIR, ROOT } from "../harness/paths.ts";
import { readRunningSpecs, RUNNING_SPECS } from "../harness/running-specs.ts";
import type { RunningSpecs } from "../harness/running-specs.ts";
import { selectTargets } from "../harness/targets.ts";
import { stopProcessTree } from "./measure.ts";
import { startVitest } from "./vitest.ts";

const PROJECTS: Record<ProjectKind, string> = {
	compile: "compile",
	harness: "harness",
	toolchain: "toolchain:*",
	ssr: "ssr:*",
	browser: "browser:*",
	hydrate: "hydrate:*",
	bench: "bench",
};

/**
 * The canaries the arguments name: a canary's id, or a layer for every canary of that layer.
 * An unknown name, or a layer without canaries, throws: a typo never runs nothing.
 */
export function selectCanaries(names: ReadonlyArray<string>): Array<Canary> {
	if (!names.length) {
		return [...CANARIES];
	}
	const selected = names.flatMap((name) => {
		if (!LAYERS.includes(name as LayerName)) {
			return [findCanary(name)];
		}
		const ofLayer = CANARIES.filter((canary) => canary.layer === name);
		if (!ofLayer.length) {
			throw new Error(`No canary proves ${name}: it is not live.`);
		}
		return ofLayer;
	});
	return [...new Set(selected)];
}

/** One part of the corpus (`--shard <index>/<count>`), from 1 to `count`. */
export interface CanaryShard {
	index: number;
	count: number;
}

/**
 * The canaries the arguments name, the shard `--shard <index>/<count>` names, if any, the seconds
 * `--time-limit <seconds>` gives the whole script, if any, and whether `--skip-node` leaves the
 * node projects out.
 */
export function parseArguments(argv: ReadonlyArray<string>): {
	names: Array<string>;
	shard: CanaryShard | undefined;
	timeLimit: number | undefined;
	skipNode: boolean;
} {
	const names: Array<string> = [];
	let shard: CanaryShard | undefined;
	let timeLimit: number | undefined;
	let skipNode = false;
	for (let index = 0; index < argv.length; index += 1) {
		const argument = argv[index]!;
		if (argument === "--") {
			continue;
		}
		if (argument === "--skip-node") {
			skipNode = true;
			continue;
		}
		const option = /^--(shard|time-limit)(?:=(.*))?$/s.exec(argument);
		if (!option) {
			names.push(argument);
			continue;
		}
		const value = option[2] ?? argv[(index += 1)] ?? "";
		if (option[1] === "time-limit") {
			if (timeLimit !== undefined) {
				throw new Error("--time-limit is given twice.");
			}
			timeLimit = /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : 0;
			if (!(timeLimit > 0)) {
				throw new Error(`--time-limit takes a number of seconds above 0: "${value}".`);
			}
			continue;
		}
		if (shard) {
			throw new Error("--shard is given twice.");
		}
		const match = /^(\d+)\/(\d+)$/.exec(value);
		const [part, count] = [Number(match?.[1]), Number(match?.[2])];
		if (!match || part < 1 || part > count) {
			throw new Error(
				`--shard takes <index>/<count>, from 1/<count> to <count>/<count>: "${value}".`,
			);
		}
		shard = { index: part, count };
	}
	return { names, shard, timeLimit, skipNode };
}

/**
 * The cases of a shard: every `count`th case of the corpus, from the `index`th. Shards 1 to
 * `count` hold every case once, and share each area's cases, so the diagnostics cases, which
 * have no spec, do not leave one shard with the browser specs.
 */
export function shardCases<T>(cases: ReadonlyArray<T>, shard: CanaryShard | undefined): Array<T> {
	return shard
		? cases.filter((_, position) => position % shard.count === shard.index - 1)
		: [...cases];
}

/**
 * The file filters of a shard. A browser project runs a spec a case, so it runs the shard's
 * specs alone; the other projects run one harness file over the corpus, which they run whole,
 * as does a project whose toolchain cannot load (`harness/unavailable.test.ts`).
 */
export function shardFilters(
	cases: ReadonlyArray<CanaryCase>,
	shard: CanaryShard | undefined,
): Array<string> {
	return shard ? ["harness/", ...cases.flatMap((info) => (info.spec ? [info.spec] : []))] : [];
}

/**
 * The Vitest arguments of a canary's runs, one after the other: its projects in one run, except
 * each project whose evidence is its specs' load failures, which runs alone. A browser page
 * must connect within Vitest's `connectTimeout` (60 s), and Angular's connects only once its
 * dependencies are optimised through the Angular linker, on the main thread every project of a
 * run shares. When the other projects' specs fail at import, they ask that thread to compile
 * and judge the corpus for six targets at once: Angular's pages connected after 23 to 29 s on
 * a laptop, against 1 s alone, and missed the deadline on CI. A page that misses it fails the
 * run, every browser project's remaining specs with it, and the verdict found them not failed.
 * Alone, a page still waits for that optimisation, so a machine loaded as a whole can still
 * delay it past the deadline: only optimising off the main thread would remove the wait.
 * The node projects run before the page projects, in a run of their own: Vitest 5.1 shares one
 * budget of pages among a group's browser projects, and the harness sizes it only for a group of
 * page projects alone, which in baseline mode is a run of them alone (ADR-0129).
 * Each run is named for its projects (`ssr`, `browser-angular`).
 */
export function canaryRuns(
	canary: Canary,
	targets: ReadonlyArray<string>,
	cases: ReadonlyArray<CanaryCase>,
	shard: CanaryShard | undefined,
): Array<{ name: string; args: Array<string> }> {
	// A canary of some targets runs their projects only: the others have nothing corrupted.
	const corrupted = (canary.targets ?? targets).filter((target) => targets.includes(target));
	const projectsOf = (kind: ProjectKind) =>
		canary.targets && kind !== "compile" && kind !== "harness" && kind !== "bench"
			? corrupted.map((target) => `${kind}:${target}`)
			: [PROJECTS[kind]];
	const loads = canaryProjects(canary).filter((kind) => kind in (canary.loadEvidence ?? {}));
	const together = canaryProjects(canary).filter((kind) => !loads.includes(kind));
	const node = together.filter((kind) => !isPageKind(kind)).flatMap(projectsOf);
	const pages = together.filter(isPageKind).flatMap(projectsOf);
	const alone = loads.flatMap((kind) => corrupted.map((target) => [`${kind}:${target}`]));
	return [node, pages, ...alone]
		.filter((projects) => projects.length)
		.map((projects) => ({
			name: projects.map((project) => project.replace(/:\*$/, "").replace(":", "-")).join("+"),
			args: [
				...projects.flatMap((project) => ["--project", project]),
				...shardFilters(cases, shard),
			],
		}));
}

/**
 * A canary's runs as the verdict judges them: each project's cells and every spec that could
 * not load, from runs of disjoint projects, and the first failed status. A run that wrote no
 * matrix or no list of load failures did not finish, so the canary has neither.
 */
export function combineRuns(runs: ReadonlyArray<CanaryRun>): CanaryRun {
	return {
		status: runs.find(({ status }) => status !== 0)?.status ?? 0,
		projects: runs.every(({ projects }) => projects)
			? Object.assign({}, ...runs.map(({ projects }) => projects))
			: undefined,
		loadFailures: runs.every(({ loadFailures }) => loadFailures)
			? runs.flatMap(({ loadFailures }) => loadFailures!)
			: undefined,
	};
}

/**
 * A canary with the evidence of some kinds of project alone, so the runner runs only those and the
 * verdict judges only those. The corruption is the same.
 */
export function onlyKinds(canary: Canary, keep: (kind: ProjectKind) => boolean): Canary {
	const kept = <T extends object>(evidence: T): T =>
		Object.fromEntries(Object.entries(evidence).filter(([kind]) => keep(kind as ProjectKind))) as T;
	const { loadEvidence, ...rest } = canary;
	const loads = kept(loadEvidence ?? {});
	return {
		...rest,
		evidence: kept(canary.evidence),
		...(Object.keys(loads).length ? { loadEvidence: loads } : {}),
	};
}

/** A canary without its node projects (`--skip-node`). One with no other throws: it would run nothing. */
export function withoutNode(canary: Canary): Canary {
	const pages = onlyKinds(canary, isPageKind);
	if (!canaryProjects(pages).length) {
		throw new Error(`--skip-node leaves ${canary.id} nothing to run: it has no page project.`);
	}
	return pages;
}

/**
 * Judges a canary's run, each kind of project on the cases it ran: a page project on the shard's,
 * and a node project on the whole corpus, which it runs whatever the shard (`shardFilters`). So
 * one shard's node projects prove them, and the others can leave them out (ADR-0188).
 */
export function judgeShard(
	canary: Canary,
	run: CanaryRun,
	targets: ReadonlyArray<string>,
	corpus: ReadonlyArray<CanaryCase>,
	shard: CanaryShard | undefined,
): CanaryVerdict {
	const verdicts = [
		{ part: onlyKinds(canary, (kind) => !isPageKind(kind)), cases: corpus },
		{ part: onlyKinds(canary, isPageKind), cases: shardCases(corpus, shard) },
	]
		.filter(({ part }) => canaryProjects(part).length)
		.map(({ part, cases }) => judgeCanary(part, run, targets, cases));
	// Both verdicts report what is wrong with the run as a whole: once is enough.
	const problems = [...new Set(verdicts.flatMap((verdict) => verdict.problems))];
	const notes = [...new Set(verdicts.flatMap((verdict) => verdict.notes))];
	return {
		caught: verdicts.length > 0 && verdicts.every(({ caught }) => caught),
		problems,
		notes,
	};
}

/** A canary that the time limit stopped in one of its Vitest runs: it has no verdict. */
export interface OutOfTime {
	/** The canary's id. */
	canary: string;
	shard: CanaryShard | undefined;
	/** The Vitest run it was in, named as `canaryRuns` names it. */
	run: string;
	specs: RunningSpecs;
	/** The log, relative to the integration package. */
	log: string;
	/** The canaries of the same script that had not started. */
	notStarted: ReadonlyArray<string>;
}

/**
 * What the log says of a canary that ran out of time: its shard, each spec that had not
 * finished, and that it has no verdict, which is not `NOT CAUGHT` (ADR-0187). A spec's last test
 * is the last one Vitest reported, which a stuck worker may have passed.
 */
export function outOfTimeReport(stopped: OutOfTime): Array<string> {
	const { canary, shard, run, specs, log, notStarted } = stopped;
	const part = shard ? `, shard ${shard.index}/${shard.count}` : "";
	const head = `[uf:canaries] ${canary}${part}: OUT OF TIME, no verdict. Its ${run} run had finished ${specs.finished} spec(s)`;
	return [
		specs.open.length
			? `${head}, and these had not finished:`
			: `${head}, and none was running: Vitest was starting or closing.`,
		...specs.open.map(
			({ project, file, lastTest }) =>
				`    ${project} ${file}${lastTest === undefined ? "" : ` (last test reported: ${JSON.stringify(lastTest)})`}`,
		),
		`    log: ${log}`,
		...(notStarted.length ? [`    not started, no verdict: ${notStarted.join(", ")}`] : []),
	];
}

/**
 * Runs `vitest run <args>` with its output appended to `log` as it comes, and resolves to its exit
 * status, or to `undefined` when the script's time ran out first.
 */
type RunVitest = (
	args: ReadonlyArray<string>,
	env: NodeJS.ProcessEnv,
	log: string,
) => Promise<number | undefined>;

/**
 * Runs one canary and judges whether its layer caught it everywhere it should. A canary whose
 * time ran out is not judged: it resolves to the name of the Vitest run it was in.
 */
async function runCanary(
	canary: Canary,
	targets: ReadonlyArray<string>,
	corpus: ReadonlyArray<CanaryCase>,
	shard: CanaryShard | undefined,
	runVitest: RunVitest,
	print: (line: string) => void,
): Promise<
	(CanaryVerdict & { log: string; seconds: number }) | { outOfTime: string; log: string }
> {
	const directory = join(CANARY_DIR, canary.id);
	rmSync(directory, { recursive: true, force: true });
	mkdirSync(directory, { recursive: true });
	const env: NodeJS.ProcessEnv = {
		...process.env,
		UF_CANARY: canary.id === "L2-ir-attribute" ? "" : canary.id,
	};
	delete env.UF_UPDATE;
	const matrixFile = join(directory, "parity-matrix.json");
	const failuresFile = join(directory, LOAD_FAILURES);
	const log = join(directory, "vitest.log");
	// The log is written as the output comes, so a run that is stopped leaves what it printed.
	writeFileSync(log, "");
	const started = performance.now();
	const vitestRuns = canaryRuns(canary, targets, shardCases(corpus, shard), shard);
	const several = vitestRuns.length > 1;
	const runs: Array<CanaryRun> = [];
	for (const { name, args } of vitestRuns) {
		const projects = args.filter((_, index) => args[index - 1] === "--project");
		print(`[uf:canaries] ${canary.id} runs ${projects.join(", ")}.`);
		if (several) {
			appendFileSync(log, `[uf:canaries] ${name}: vitest run ${args.join(" ")}\n`);
		}
		const status = await runVitest(args, env, log);
		if (status === undefined) {
			return { outOfTime: name, log };
		}
		const matrix = existsSync(matrixFile)
			? (JSON.parse(readFileSync(matrixFile, "utf8")) as PartialMatrix)
			: undefined;
		const loadFailures = readLoadFailures(failuresFile);
		// Each run's files are kept apart, where a failed run can be read, so the next run writes
		// both afresh and one that writes neither is not read as the last one.
		if (several) {
			mkdirSync(join(directory, name), { recursive: true });
			for (const file of [matrixFile, failuresFile].filter((path) => existsSync(path))) {
				renameSync(file, join(directory, name, basename(file)));
			}
		}
		runs.push({ status, projects: matrix?.byProject, loadFailures });
	}
	const seconds = (performance.now() - started) / 1000;
	return {
		...judgeShard(canary, combineRuns(runs), targets, corpus, shard),
		log,
		seconds,
	};
}

async function main(): Promise<number> {
	const { names, shard, timeLimit, skipNode } = parseArguments(process.argv.slice(2));
	const canaries = selectCanaries(names).map((canary) => (skipNode ? withoutNode(canary) : canary));
	const targets = selectTargets(process.env.UF_TARGETS);
	const corpus = listCases().map(canaryCase);
	const print = (line: string) => process.stdout.write(`${line}\n`);
	if (shard) {
		print(
			`[uf:canaries] Shard ${shard.index}/${shard.count}: ${shardCases(corpus, shard).length} cases.`,
		);
	}
	if (skipNode) {
		print("[uf:canaries] --skip-node: the node projects are left out, and not judged.");
	}

	// The limit counts from here and covers every canary of the script. Its timer holds nothing
	// open: a script whose canaries have all been judged ends at once.
	const outOfTime =
		timeLimit === undefined
			? new Promise<undefined>(() => {})
			: delay(timeLimit * 1000, undefined, { ref: false });
	let running: ChildProcess | undefined;
	let stopped: Promise<never> | undefined;
	const runVitest: RunVitest = async (args, env, log) => {
		// A group of its own, so the whole tree can be stopped, the browsers with it.
		const vitest = startVitest(args, env, {
			ownGroup: true,
			onOutput: (chunk) => appendFileSync(log, chunk),
		});
		running = vitest.child;
		const ended = await Promise.race([vitest.done, outOfTime]);
		// An interrupt is stopping this Vitest: its end is not a run to judge.
		if (stopped) {
			return stopped;
		}
		if (!ended) {
			return undefined;
		}
		running = undefined;
		return ended.status;
	};
	/** Stops the Vitest that is running, once, and ends the script as failed. */
	const stop = (): Promise<never> =>
		(stopped ??= (async () => {
			if (running?.pid !== undefined) {
				await stopProcessTree(running.pid);
			}
			// Not `exitCode`: a process the stop left may hold Vitest's pipes open.
			process.exit(1);
		})());
	// Vitest's group is not the terminal's, so an interrupt is passed on. Not `once`: a second
	// signal must not end this script while the tree is being stopped.
	for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
		process.on(signal, () => void stop());
	}

	const missed: Array<string> = [];
	const missedLine = () =>
		`[uf:canaries] ${missed.length} of ${canaries.length} canaries were not caught: ${missed.join(", ")}. Logs and matrices: ${relative(ROOT, CANARY_DIR)}/<id>/.`;
	for (const [position, canary] of canaries.entries()) {
		const verdict = await runCanary(canary, targets, corpus, shard, runVitest, print);
		if ("outOfTime" in verdict) {
			// The report first, so a slow stop cannot lose it. A canary out of time is not a missed
			// one: only those judged earlier are.
			const report = outOfTimeReport({
				canary: canary.id,
				shard,
				run: verdict.outOfTime,
				specs: readRunningSpecs(join(CANARY_DIR, canary.id, RUNNING_SPECS)),
				log: relative(ROOT, verdict.log),
				notStarted: canaries.slice(position + 1).map(({ id }) => id),
			});
			for (const line of [...report, ...(missed.length ? [missedLine()] : [])]) {
				print(line);
			}
			return stop();
		}
		print(
			`[uf:canaries] ${canary.id} (${canary.layer}, ${canaryProjects(canary).join(" + ")}): ${verdict.caught ? "caught" : "NOT CAUGHT"} in ${verdict.seconds.toFixed(1)} s`,
		);
		for (const note of verdict.notes) {
			print(`    (${note})`);
		}
		for (const problem of verdict.problems) {
			print(`    ${problem}`);
		}
		if (!verdict.caught) {
			print(`    log: ${relative(ROOT, verdict.log)}`);
			missed.push(canary.id);
		}
	}
	print(
		missed.length
			? missedLine()
			: `[uf:canaries] All ${canaries.length} canaries were caught on every case and target they corrupt (${targets.join(", ")}${shard ? `; shard ${shard.index}/${shard.count}` : ""}).`,
	);
	return missed.length ? 1 : 0;
}

if (import.meta.main) {
	process.exitCode = await main();
}
