// A page retires after a set number of spec files (the corpus's ADR-0165), end to end through the
// repository's Vitest patch, with the browser `parityBrowser` configures: a project's page runs
// `browser.ufFilesPerPage` files, then closes with its context, and a new page takes the next file.
// The corpus sets the limit (`FILES_PER_PAGE`); its harness project runs where no browser is
// installed, so the browser runs are here.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { Writable } from "node:stream";

import { afterAll, describe, expect, it } from "vitest";
import { startVitest } from "vitest/node";
import type { BrowserCommand, BrowserProviderOption } from "vitest/node";

import { parityBrowser } from "../src/node/index.ts";
import { packageRoot } from "./parity/project.ts";

/** Inside the package, so the spec files resolve its Vitest. */
const SCRATCH = join(packageRoot, ".uf-tmp");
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

/** What one spec file saw when it ran. */
interface FileRun {
	file: string;
	page: string;
	/** The browser contexts open in the project's browser while the file ran. */
	openContexts: number;
}

/** A run of `files` spec files: what each saw, in the order they ran, and the pages it opened. */
async function runPages(
	files: number,
	options: { filesPerPage?: number; pages?: number; isolate?: boolean },
): Promise<{ runs: Array<FileRun>; opened: number; output: string }> {
	mkdirSync(SCRATCH, { recursive: true });
	const dir = mkdtempSync(join(SCRATCH, "pages-"));
	dirs.push(dir);
	for (let index = 1; index <= files; index += 1) {
		writeFileSync(join(dir, `file-${index}.spec.js`), SPEC);
	}
	const runs: Array<FileRun> = [];
	const ufPage: BrowserCommand<[]> = (context) => {
		runs.push({
			file: basename(context.testPath ?? "?"),
			page: context.sessionId,
			openContexts: context.context.browser()?.contexts().length ?? 0,
		});
	};
	// Every page Vitest opens goes through its provider's `openPage`: a page that runs no file too.
	const opened = new Set<string>();
	const browser = parityBrowser({ name: "pages", commands: { ufPage } });
	const playwright = browser.provider;
	if (!playwright) {
		throw new Error("parityBrowser configures no provider.");
	}
	const provider: BrowserProviderOption = {
		...playwright,
		providerFactory(project) {
			const created = playwright.providerFactory(project);
			const openPage = created.openPage.bind(created);
			created.openPage = (sessionId, url, pageOptions) => {
				opened.add(sessionId);
				return openPage(sessionId, url, pageOptions);
			};
			return created;
		},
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
				...browser,
				provider,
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
	expect(runs, output).toHaveLength(files);
	return { runs, opened: opened.size, output };
}

/** How many files each page ran, in the order the pages first ran one. */
function filesPerPage(runs: ReadonlyArray<FileRun>): Array<number> {
	const counts = new Map<string, number>();
	for (const { page } of runs) {
		counts.set(page, (counts.get(page) ?? 0) + 1);
	}
	return [...counts.values()];
}

describe("a page retires after browser.ufFilesPerPage spec files", () => {
	it("hands the file after the limit to a new page", async () => {
		const { runs, opened, output } = await runPages(5, { filesPerPage: 2 });
		expect(filesPerPage(runs), output).toEqual([2, 2, 1]);
		expect(opened, output).toBe(3);
	}, 120_000);

	it("closes the retired page's context before the next file runs", async () => {
		const { runs, output } = await runPages(5, { filesPerPage: 2 });
		expect(
			runs.map((run) => run.openContexts),
			output,
		).toEqual([1, 1, 1, 1, 1]);
	}, 120_000);

	it("opens no page after the last file, when the last page ends on its limit", async () => {
		const { runs, opened, output } = await runPages(4, { filesPerPage: 2 });
		expect(filesPerPage(runs), output).toEqual([2, 2]);
		expect(opened, output).toBe(2);
	}, 120_000);

	it("keeps one page for every file without a limit", async () => {
		const { runs, opened, output } = await runPages(5, {});
		expect(filesPerPage(runs), output).toEqual([5]);
		expect(opened, output).toBe(1);
	}, 120_000);

	it("runs no page past its limit, and holds the page count, with several pages at once", async () => {
		const { runs, output } = await runPages(9, { filesPerPage: 2, pages: 2 });
		expect(new Set(runs.map((run) => run.file)).size, output).toBe(9);
		for (const count of filesPerPage(runs)) {
			expect(count, output).toBeLessThanOrEqual(2);
		}
		expect(new Set(runs.map((run) => run.page)).size, output).toBeGreaterThanOrEqual(5);
		expect(Math.max(...runs.map((run) => run.openContexts)), output).toBeLessThanOrEqual(2);
	}, 120_000);

	it("retires a page that gives every file a fresh tester frame too", async () => {
		const { runs, output } = await runPages(4, { filesPerPage: 3, isolate: true });
		expect(filesPerPage(runs), output).toEqual([3, 1]);
	}, 120_000);
});
