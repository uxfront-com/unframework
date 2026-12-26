// A project's browser closes once its last spec file ends (ADR-0176), end to end: two browser
// projects run one after the other, and the second one's spec asks whether the first one's browser
// is still open. This repository's Vitest patch closes a finished browser too (ADR-0135), in a
// one-off run alone, so the run tells Vitest's pool that it watches: what closes here is the
// plugin, as in a project that installs this package beside an unpatched Vitest.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Writable } from "node:stream";

import type { Browser } from "playwright";
import { afterAll, describe, expect, it } from "vitest";
import type { TestProjectInlineConfiguration } from "vitest/config";
import { startVitest } from "vitest/node";
import type { BrowserCommand, Reporter, Vitest } from "vitest/node";

import {
	CLOSE_FINISHED_BROWSER,
	closeFinishedBrowser,
	recordPages,
} from "../src/config/close-browser.ts";
import { defineTestConfig } from "../src/config/index.ts";
import { parityBrowser } from "../src/node/index.ts";
import { packageRoot } from "./parity/project.ts";

/** Inside the package, so the spec files resolve its Vitest. */
const SCRATCH = join(packageRoot, ".uf-tmp");
const FIRST_FILES = 3;
/** How long the second project's spec waits for the first browser to close. */
const CLOSES_WITHIN = 5000;

const dirs: Array<string> = [];
afterAll(() => {
	for (const dir of dirs) {
		rmSync(dir, { recursive: true, force: true });
	}
});

const spec = (command: string) =>
	`import { it } from "vitest";\nimport { commands } from "vitest/browser";\nit("runs", async () => {\n\tawait commands.${command}();\n});\n`;

/** Whether the first project's browser was still open while the second project ran. */
async function firstStaysOpen(options: {
	closes: boolean;
	isolate: boolean;
}): Promise<{ open: boolean | undefined; output: string }> {
	mkdirSync(SCRATCH, { recursive: true });
	const root = mkdtempSync(join(SCRATCH, "close-browser-"));
	dirs.push(root);
	for (let index = 1; index <= FIRST_FILES; index += 1) {
		writeFileSync(join(root, `first-${index}.spec.js`), spec("ufFirst"));
	}
	writeFileSync(join(root, "second.spec.js"), spec("ufSecond"));

	let first: Browser | null = null;
	let open: boolean | undefined;
	const ufFirst: BrowserCommand<[]> = (context) => {
		first = context.context.browser();
	};
	const ufSecond: BrowserCommand<[]> = async () => {
		const until = Date.now() + CLOSES_WITHIN;
		while (first?.isConnected() && Date.now() < until) {
			await new Promise((resolve) => {
				setTimeout(resolve, 50);
			});
		}
		open = first?.isConnected();
	};
	const project = (name: string, include: string, group: number) => {
		const browser = parityBrowser({ name, commands: { ufFirst, ufSecond } });
		return {
			root,
			plugins: options.closes ? [closeFinishedBrowser()] : [],
			test: {
				name,
				include: [include],
				isolate: options.isolate,
				sequence: { groupOrder: group },
				browser: { ...browser, provider: recordPages(browser.provider!) },
			},
		} satisfies TestProjectInlineConfiguration;
	};

	let output = "";
	const sink = new Writable({
		write(chunk, _encoding, done) {
			output += String(chunk);
			done();
		},
	});
	let running: Vitest | undefined;
	const holdPatch: Reporter = {
		onInit(vitest) {
			running = vitest;
		},
		onTestRunStart() {
			running!.config.watch = true;
		},
		onTestRunEnd() {
			running!.config.watch = false;
		},
	};
	const vitest = await startVitest(
		[],
		{
			root,
			config: false,
			run: true,
			watch: false,
			maxWorkers: 2,
			reporters: ["default", holdPatch],
		},
		{
			test: {
				projects: [project("first", "first-*.spec.js", 0), project("second", "second.spec.js", 1)],
			},
		},
		{ stdout: sink, stderr: sink },
	);
	expect(
		vitest.state.getTestModules().map((module) => module.state()),
		output,
	).toEqual(Array.from({ length: FIRST_FILES + 1 }, () => "passed"));
	expect(vitest.state.getUnhandledErrors(), output).toEqual([]);
	await vitest.close();
	return { open, output };
}

describe("a finished project's browser", () => {
	it.each([{ isolate: true }, { isolate: false }])(
		"closes before the run ends, with isolate: $isolate",
		async ({ isolate }) => {
			const { open, output } = await firstStaysOpen({ closes: true, isolate });
			expect(open, output).toBe(false);
		},
		120_000,
	);

	it("stays open without the plugin, so the test above can fail", async () => {
		const { open, output } = await firstStaysOpen({ closes: false, isolate: true });
		expect(open, output).toBe(true);
	}, 120_000);

	it("closes in every browser project defineTestConfig builds", async () => {
		const root = mkdtempSync(join(SCRATCH, "close-config-"));
		dirs.push(root);
		mkdirSync(join(root, "test/badge"), { recursive: true });
		writeFileSync(
			join(root, "unframework.config.ts"),
			'const targets: readonly ("vue" | "react")[] = ["vue", "react"];\nexport default { targets };\n',
		);
		writeFileSync(
			join(root, "test/badge/Badge.uf.tsx"),
			"export default function Badge() {\n  return <b>New</b>;\n}\n",
		);
		writeFileSync(
			join(root, "test/badge/badge.test.ts"),
			'import { it } from "@unframework.dev/testing";\n',
		);
		const config = await defineTestConfig({ root });
		const projects = (config.test?.projects ?? []) as Array<TestProjectInlineConfiguration>;
		const closing = projects
			.filter((each) =>
				(each.plugins ?? [])
					.flat()
					.some((plugin) => plugin && "name" in plugin && plugin.name === CLOSE_FINISHED_BROWSER),
			)
			.map((each) => each.test?.name);
		expect(closing).toEqual(["browser:vue", "browser:react"]);
	});
});
