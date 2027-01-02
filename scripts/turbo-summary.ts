// What turbo restored from its cache in a CI job, and what it ran: ci.yml's jobs that restore the
// cache run this after turbo (ADR-0192). It reads the run summaries turbo writes to `.turbo/runs`
// under TURBO_RUN_SUMMARY, prints each task, and appends the same list to $GITHUB_STEP_SUMMARY.
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** What this reads of a run summary. */
export interface TurboRun {
	execution: { command: string };
	tasks: Array<{ taskId: string; command: string; cache: { status: "HIT" | "MISS" } }>;
}

/** The Markdown for a job's turbo runs: each command, then its restored tasks and the ones it ran. */
export function turboReport(job: string, runs: ReadonlyArray<TurboRun>): string {
	const sections = runs.map(({ execution, tasks }) => {
		// Turbo lists a package without the script too.
		const real = tasks.filter(({ command }) => command !== "<NONEXISTENT>");
		const list = (status: string) =>
			real.filter(({ cache }) => cache.status === status).map(({ taskId }) => `\`${taskId}\``);
		const [restored, ran] = [list("HIT"), list("MISS")];
		return [
			`\`${execution.command}\`: ${restored.length} of ${real.length} restored`,
			"",
			...(restored.length
				? [
						`- Not run, restored from the cache since no input changed since the run that saved them: ${restored.join(", ")}`,
					]
				: []),
			...(ran.length ? [`- Run: ${ran.join(", ")}`] : []),
		].join("\n");
	});
	return `### Turbo's cache in \`${job}\`\n\n${sections.join("\n\n")}\n`;
}

if (import.meta.main) {
	const directory = join(import.meta.dirname, "..", ".turbo", "runs");
	// A run's id sorts by its time. No file means turbo never ran, which fails here (P2).
	const runs = readdirSync(directory)
		.filter((name) => name.endsWith(".json"))
		.toSorted()
		.map((name) => JSON.parse(readFileSync(join(directory, name), "utf8")) as TurboRun);
	const report = turboReport(process.env.GITHUB_JOB ?? "this run", runs);
	process.stdout.write(report);
	if (process.env.GITHUB_STEP_SUMMARY) {
		appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
	}
}
