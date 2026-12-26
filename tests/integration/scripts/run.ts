// `pnpm test` and `pnpm test:update`: the run's Vitest processes, then the parity summary,
// whatever their result, so a red run still leaves its matrix. Arguments after the script name go
// to Vitest (`pnpm test -- --project compile`).
//
// A run of several targets is one process per target, a lane, from a pool of UF_LANES, after the
// reference's job (ADR-0160, `scripts/lanes.ts`). Each process's output prints whole when it
// ends, after a line that says what it ran and how. A run of one target's projects is one
// process, its output as it comes.
//
// A local run is scoped by what changed since the merge base of UF_SCOPE (`origin/main` by default)
// and HEAD: a lane runs when a file of one of its cases changed, its page projects on those cases
// alone, and the summary lists what did not run (ADR-0167, ADR-0177, `scripts/scope.ts`). CI
// names its own ref for a pull request's lane jobs (ADR-0178), and UF_SCOPE=all runs every lane.
//
// `--update` sets UF_UPDATE=1 (ADR-0029): the compile project writes the goldens and the
// reference target the shared expectations. It is refused in CI, which never writes.
import { performance } from "node:perf_hooks";

import { resolveHarnessMode } from "@unframework.dev/testing/node";

import { caseConfigs, listCases } from "../harness/cases.ts";
import { scheduleRun, scopeSchedule } from "./lanes.ts";
import type { Job, Schedule } from "./lanes.ts";
import { resolveScope, SCOPE_ALL, SCOPE_ENV } from "./scope.ts";
import { runSummary } from "./summary.ts";
import { isCI, runVitest, startVitest } from "./vitest.ts";
import type { StartedVitest } from "./vitest.ts";

const update = process.argv.includes("--update");
const args = process.argv.slice(2).filter((arg) => arg !== "--update" && arg !== "--");

if (update && isCI(process.env)) {
	console.error("[uf] CI never writes artefacts: refusing `pnpm test:update` while CI is set.");
	process.exit(1);
}
if (update && process.env.UF_CANARY) {
	console.error(
		"[uf] A canary run never writes artefacts: unset UF_CANARY for `pnpm test:update`.",
	);
	process.exit(1);
}

const env = { ...process.env, ...(update ? { UF_UPDATE: "1" } : {}) };
const started = new Date();
const scheduled = scheduleRun({
	args,
	env,
	mode: resolveHarnessMode({ env, platform: process.platform, argv: args }),
	cases: caseConfigs(listCases()),
	runId: `${started.getTime().toString(36)}-${process.pid}`,
});
const schedule = scheduled.kind === "lanes" ? scoped(scheduled) : scheduled;

/** The lanes schedule without what the change can't affect, its scope printed (ADR-0167, ADR-0177). */
function scoped(lanes: Extract<Schedule, { kind: "lanes" }>): Extract<Schedule, { kind: "lanes" }> {
	const scope = resolveScope({
		args,
		env,
		update,
		targets: lanes.lanes.map((lane) => lane.name),
	});
	if (scope.kind === "every") {
		console.log(`[uf:scope] every lane runs: ${scope.reason}`);
		return lanes;
	}
	const result = scopeSchedule(lanes, scope.lanes, scope.reason);
	const running = result.lanes.map((lane) => `${lane.name} (${scope.lanes[lane.name]!.length})`);
	console.log(
		`[uf:scope] ${scope.files} changed file(s) since ${scope.ref} (${scope.mergeBase.slice(0, 9)}): ${running.length ? `running the lane(s), each on its changed case(s), of ${running.join(", ")}` : "no case's files changed, so no lane runs"}; ${result.notRun.filter((each) => !each.cases).length} lane(s) not run. ${SCOPE_ENV}=${SCOPE_ALL} runs every lane on every case.`,
	);
	return result;
}

if (schedule.kind === "single") {
	const { status } = runVitest(args, env);
	// The summary judges what this run selected; only CI's parity job requires every project.
	const summary = runSummary(env, { since: started, requireComplete: false });
	process.exitCode = status || summary;
} else {
	const running = new Set<StartedVitest>();
	// Each process is in the terminal's group and takes its Ctrl-C itself; a signal sent to the
	// scheduler alone reaches them here.
	for (const signal of ["SIGINT", "SIGTERM"] as const) {
		process.on(signal, () => {
			for (const { child } of running) {
				child.kill(signal);
			}
			process.exit(1);
		});
	}
	const results: Array<{ job: Job; status: number; empty: boolean; line: string }> = [];
	const start = performance.now();
	const at = () => `${((performance.now() - start) / 1000).toFixed(0)}s`;
	const run = async (job: Job): Promise<void> => {
		const from = at();
		console.log(`[uf:lanes] ${job.name}: started at ${from}, ${job.projects.join(", ")}`);
		const vitest = startVitest(job.args, { ...env, ...job.env });
		running.add(vitest);
		const { status, signal, output } = await vitest.done;
		running.delete(vitest);
		const tests = / Tests .*/.exec(output)?.[0]?.trim() ?? "no tests line";
		const line = `${job.name}: ${from} → ${at()}, exit ${signal ?? status}, ${tests}`;
		process.stdout.write(`\n[uf:lanes] ── ${job.name} (${job.projects.join(", ")}) ──\n${output}`);
		console.log(`[uf:lanes] ${line}`);
		results.push({ job, status, empty: /No test files found/.test(output), line });
	};
	const pool = async (): Promise<void> => {
		const queue = [...schedule.lanes];
		const worker = async (): Promise<void> => {
			for (let job = queue.shift(); job; job = queue.shift()) {
				await run(job);
			}
		};
		await Promise.all(Array.from({ length: Math.min(schedule.pool, queue.length) }, worker));
	};
	await Promise.all([
		schedule.node && run(schedule.node),
		(schedule.reference ? run(schedule.reference) : Promise.resolve()).then(pool),
	]);
	console.log(`\n[uf:lanes] ${results.length} process(es), ${schedule.pool} lane(s) at once:`);
	for (const { line } of results) {
		console.log(`  ${line}`);
	}
	let status = results.some((result) => result.status !== 0) ? 1 : 0;
	// Each process passes with no test files, since a filter may leave a lane none: the run as a
	// whole still needs one, as one process did.
	if (results.every((result) => result.empty)) {
		console.error("[uf:lanes] No test files found in any process of the run.");
		status = 1;
	}
	const summary = runSummary(env, {
		since: started,
		requireComplete: false,
		// Each process's projects: one that died before it reported is missing, never partial.
		requiredProjects: schedule.projects,
		notRun: schedule.notRun,
	});
	process.exitCode = status || summary;
}
