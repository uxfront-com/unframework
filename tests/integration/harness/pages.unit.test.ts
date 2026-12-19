// Every page project of the corpus retires its page after FILES_PER_PAGE spec files (ADR-0164).
// The Vitest patch's own behavior runs in a browser, in the testing package's
// test/pages.test.ts, since this project runs where no browser is installed.
import { describe, expect, inject, it } from "vitest";
import type { UserWorkspaceConfig } from "vitest/config";

import { FILES_PER_PAGE, harnessProjects } from "./projects.ts";

describe("FILES_PER_PAGE", () => {
	it("is set on every page project, browser and hydrate", async () => {
		const setup = {
			harness: inject("ufHarness"),
			mode: { update: false, pixels: "baseline", canary: null, ci: false } as const,
			targets: ["vue", "react"],
			projectFilter: ["browser:*", "hydrate:*"],
		};
		const configs = await Promise.all(
			harnessProjects(setup)
				.filter((project) => typeof project === "function")
				.map(async (project) => (await (project as () => Promise<UserWorkspaceConfig>)()).test),
		);
		const pages = configs.flatMap((test) =>
			typeof test?.name === "string" && /^(?:browser|hydrate):/.test(test.name)
				? [{ name: test.name, filesPerPage: test.browser?.ufFilesPerPage }]
				: [],
		);
		expect(pages).toEqual(
			["browser:vue", "browser:react", "hydrate:vue", "hydrate:react"].map((name) => ({
				name,
				filesPerPage: FILES_PER_PAGE,
			})),
		);
	}, 120_000);
});
