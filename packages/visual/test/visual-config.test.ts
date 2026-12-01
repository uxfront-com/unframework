// The projects a visual run gives Vitest: defineTestConfig's browser projects, which keep its
// options through the visual run's own.
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { discoverExamples } from "../src/examples.ts";
import { visualConfig, writeSpecs } from "../src/run.ts";

const root = fileURLToPath(new URL("fixtures/differs", import.meta.url));

describe("visualConfig", () => {
	it("keeps Vitest's module cache off in every project (ADR-0129)", async () => {
		const examples = discoverExamples({ root });
		const specs = writeSpecs(root, examples);
		const { vite } = await visualConfig(
			root,
			`${root}/.unframework/visual`,
			examples,
			specs,
			"live",
		);
		const projects = (vite.test?.projects ?? []) as Array<{
			test?: { name?: unknown; fsModuleCache?: boolean };
		}>;
		expect(projects.map((project) => [project.test?.name, project.test?.fsModuleCache])).toEqual([
			["browser:react", false],
			["browser:vue", false],
		]);
	});
});
