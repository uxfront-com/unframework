import { describe, expect, it } from "vitest";

import { turboReport } from "../../../scripts/turbo-summary.ts";
import type { TurboRun } from "../../../scripts/turbo-summary.ts";

const task = (taskId: string, status: "HIT" | "MISS", command = "tsdown") => ({
	taskId,
	command,
	cache: { status },
});

describe("turboReport", () => {
	it("lists each task turbo restored with the reason, apart from the ones it ran", () => {
		const run: TurboRun = {
			execution: { command: "turbo run build" },
			tasks: [
				task("@unframework.dev/ir#build", "HIT"),
				task("web#build", "MISS"),
				task("@unframework.dev/e2e#build", "MISS", "<NONEXISTENT>"),
			],
		};
		expect(turboReport("check", [run])).toBe(
			[
				"### Turbo's cache in `check`",
				"",
				"`turbo run build`: 1 of 2 restored",
				"",
				"- Not run, restored from the cache since no input changed since the run that saved them: `@unframework.dev/ir#build`",
				"- Run: `web#build`",
				"",
			].join("\n"),
		);
	});

	it("leaves out a list with no task", () => {
		const run: TurboRun = {
			execution: { command: "turbo run build" },
			tasks: [task("web#build", "MISS")],
		};
		expect(turboReport("check", [run])).not.toContain("Not run");
	});
});
