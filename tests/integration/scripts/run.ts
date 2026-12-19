// `pnpm test` and `pnpm test:update`: the run's Vitest processes, then the parity summary,
// whatever their result, so a red run still leaves its matrix. Arguments after the script name go
// to Vitest (`pnpm test -- --project compile`).
//
// A run of several targets is one process per target, a lane, from a pool of UF_LANES, after the
// reference's job (ADR-0159, `scripts/lanes.ts`). Each process's output prints whole when it
// ends, after a line that says what it ran and how. A run of one target's projects is one
// process, its output as it comes.
//
// `--update` sets UF_UPDATE=1 (ADR-0029): the compile project writes the goldens and the
// reference target the shared expectations. It is refused in CI, which never writes.
import { performance } from "node:perf_hooks";

import { resolveHarnessMode } from "@unframework.dev/testing/node";

import { caseConfigs, listCases } from "../harness/cases.ts";
import { scheduleRun } from "./lanes.ts";
import type { Job } from "./lanes.ts";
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
const schedule = scheduleRun({
	args,
	env,
	mode: resolveHarnessMode({ env, platform: process.platform, argv: args }),
	cases: caseConfigs(listCases()),
	runId: `${started.getTime().toString(36)}-${process.pid}`,
});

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
	});
	process.exitCode = status || summary;
}
