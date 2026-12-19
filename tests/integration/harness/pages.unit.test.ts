// A page retires after a set number of spec files (ADR-0164), end to end through Vitest's patched
// browser pool: a project's page runs `ufFilesPerPage` files, then a new page takes the next one,
// and the last file closes no page. Every page project of the corpus sets FILES_PER_PAGE.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { Writable } from "node:stream";

import { parityBrowser } from "@unframework.dev/testing/node";
import { afterAll, describe, expect, inject, it } from "vitest";
import type { UserWorkspaceConfig } from "vitest/config";
import { startVitest } from "vitest/node";
import type { BrowserCommand } from "vitest/node";

import { ROOT } from "./paths.ts";
import { FILES_PER_PAGE, harnessProjects } from "./projects.ts";

/** Inside the package, so the spec files resolve its Vitest. */
const SCRATCH = join(ROOT, ".uf-tmp");
const SPEC = `import { it } from "vitest";
import { commands } from "vitest/browser";

it("names its page", async () => {
	await commands.ufPage();
});
`;

const dirs: Array<string> = [];

afterAll(() => {
	for (const dir of dirs) {
		rmSync(dir, { recursive: true, force: true });
	}
});

/** The page each spec file ran on, in the order the files ran, from a run of `files` files. */
async function pagesOf(
	files: number,
	options: { filesPerPage?: number; pages?: number; isolate?: boolean },
): Promise<{ order: Array<string>; pages: Array<string>; output: string }> {
	mkdirSync(SCRATCH, { recursive: true });
	const dir = mkdtempSync(join(SCRATCH, "pages-"));
	dirs.push(dir);
	for (let index = 1; index <= files; index += 1) {
		writeFileSync(join(dir, `file-${index}.spec.js`), SPEC);
	}
	const ran: Array<{ file: string; page: string }> = [];
	const ufPage: BrowserCommand<[]> = (context) => {
		ran.push({ file: basename(context.testPath ?? "?"), page: context.sessionId });
	};
	let output = "";
	const sink = new Writable({
		write(chunk, _encoding, done) {
			output += String(chunk);
			done();
		},
	});
	const vitest = await startVitest(
		[],
		{
			root: dir,
			config: false,
			watch: false,
			include: ["*.spec.js"],
			isolate: options.isolate ?? false,
			maxWorkers: options.pages ?? 1,
			browser: {
				...parityBrowser({ name: "pages", commands: { ufPage } }),
				...(options.filesPerPage === undefined ? {} : { ufFilesPerPage: options.filesPerPage }),
			},
		},
		undefined,
		{ stdout: sink, stderr: sink },
	);
	const failed = vitest.state.getTestModules().filter((module) => module.state() !== "passed");
	expect(
		failed.map((module) => module.moduleId),
		output,
	).toEqual([]);
	expect(ran, output).toHaveLength(files);
	return {
		order: ran.map((entry) => entry.file),
		pages: ran.map((entry) => entry.page),
		output,
	};
}

/** How many files each page ran, in the order the pages first ran one. */
function filesPerPage(pages: ReadonlyArray<string>): Array<number> {
	const counts = new Map<string, number>();
	for (const page of pages) {
		counts.set(page, (counts.get(page) ?? 0) + 1);
	}
	return [...counts.values()];
}

describe("a page retires after a set number of spec files (ADR-0164)", () => {
	it("hands the file after the limit to a new page, and the last file closes none", async () => {
		const { pages, output } = await pagesOf(5, { filesPerPage: 2 });
		expect(filesPerPage(pages), output).toEqual([2, 2, 1]);
	}, 120_000);

	it("keeps one page for every file without a limit", async () => {
		const { pages, output } = await pagesOf(5, {});
		expect(filesPerPage(pages), output).toEqual([5]);
	}, 120_000);

	it("runs no page past its limit with several pages at once", async () => {
		const { order, pages, output } = await pagesOf(9, { filesPerPage: 2, pages: 2 });
		expect(new Set(order).size, output).toBe(9);
		for (const count of filesPerPage(pages)) {
			expect(count, output).toBeLessThanOrEqual(2);
		}
		expect(new Set(pages).size, output).toBeGreaterThanOrEqual(5);
	}, 120_000);

	it("retires a page that gives every file a fresh tester frame too", async () => {
		const { pages, output } = await pagesOf(4, { filesPerPage: 3, isolate: true });
		expect(filesPerPage(pages), output).toEqual([3, 1]);
	}, 120_000);
});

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
