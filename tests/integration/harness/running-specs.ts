// The specs a run has started and not finished: a canary that runs out of time says where it
// stopped from them (ADR-0187). A canary run appends one line an event to a file next to its
// matrix, synchronously, so a run that is stopped, or whose main thread is stuck, loses none.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, sep } from "node:path";

/** The file a canary run writes its specs' events to, in `.canary/<id>/`, as JSON lines. */
export const RUNNING_SPECS = "specs.jsonl";

/** One line of the file: a spec was queued, reported a test as ready, or ended. */
interface SpecEvent {
	event: "queued" | "test" | "ended";
	/** The Vitest project, such as `browser:react`. */
	project: string;
	/** The module, relative to the root, such as `cases/basics/hello/hello.test.ts`. */
	file: string;
	/** The test's full name, on a `test` event. */
	test?: string;
}

/** A spec that was queued and has not ended. */
export interface OpenSpec {
	project: string;
	file: string;
	/**
	 * The last test Vitest reported as ready in it. Not the test that stalled: a stuck worker's
	 * reports lag, and an `ssr` project runs most of the corpus from one file.
	 */
	lastTest: string | undefined;
}

/** What a run's file says of its specs: how many ended, and those still open, in queue order. */
export interface RunningSpecs {
	finished: number;
	open: Array<OpenSpec>;
}

/** The part of a Vitest test module the reporter reads. */
interface ReportedModule {
	project: { name: string };
	moduleId: string;
}

/** The part of a Vitest test case the reporter reads. */
interface ReportedTest {
	module: ReportedModule;
	fullName: string;
}

/** Appends each spec's events to `file`, which every Vitest run starts afresh. */
export class RunningSpecsReporter {
	readonly #file: string;
	readonly #root: string;

	/** `root`: what the modules' paths are relative to. */
	constructor(options: { file: string; root: string }) {
		this.#file = options.file;
		this.#root = options.root;
	}

	onInit(): void {
		mkdirSync(dirname(this.#file), { recursive: true });
		writeFileSync(this.#file, "");
	}

	// Queued, not started: a spec can stall while it is imported.
	onTestModuleQueued(module: ReportedModule): void {
		this.#append("queued", module);
	}

	onTestCaseReady(test: ReportedTest): void {
		this.#append("test", test.module, test.fullName);
	}

	onTestModuleEnd(module: ReportedModule): void {
		this.#append("ended", module);
	}

	#append(event: SpecEvent["event"], module: ReportedModule, test?: string): void {
		const line: SpecEvent = {
			event,
			project: module.project.name,
			file: relative(this.#root, module.moduleId).split(sep).join("/"),
			...(test === undefined ? {} : { test }),
		};
		appendFileSync(this.#file, `${JSON.stringify(line)}\n`);
	}
}

/**
 * The specs of the run that wrote `file`. A run that wrote none has no spec, and a line that a
 * stopped run cut off is skipped.
 */
export function readRunningSpecs(file: string): RunningSpecs {
	const open = new Map<string, OpenSpec>();
	let finished = 0;
	for (const line of existsSync(file) ? readFileSync(file, "utf8").split("\n") : []) {
		let entry: SpecEvent;
		try {
			entry = JSON.parse(line) as SpecEvent;
		} catch {
			continue;
		}
		const key = `${entry.project} ${entry.file}`;
		if (entry.event === "queued") {
			open.set(key, { project: entry.project, file: entry.file, lastTest: undefined });
		} else if (entry.event === "ended") {
			finished += open.delete(key) ? 1 : 0;
		} else if (open.has(key)) {
			open.get(key)!.lastTest = entry.test;
		}
	}
	return { finished, open: [...open.values()] };
}
