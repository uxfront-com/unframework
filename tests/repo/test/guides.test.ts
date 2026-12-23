// The repair guides (ADR-0173): each has the shape an agent reads, and its example is proven by the
// command its own `## Confirm` gives, run on both versions.
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { main } from "@unframework.dev/cli";
import { catalogue, lookup } from "@unframework.dev/diagnostics";
import type { Diagnostic } from "@unframework.dev/diagnostics";
import { checkExamples, discoverExamples, readExampleRequirements } from "@unframework.dev/visual";
import { afterEach, describe, expect, it } from "vitest";

import { composeGuide, readGuides } from "../../../apps/web/modules/guides/compose.ts";
import { root as repository } from "./workspace.ts";

const GUIDES = join(repository, "apps/web/content/guides");
const PACKAGE = join(repository, "packages/unframework");

const NOT_A_SOURCE =
	"A config, a project, a packager or a bundler causes it, and not a component's source.";
const COMPILER_LIMIT = "It's the compiler's own bug or limit, which no source triggers on purpose.";
const CORRECT_CODE =
	"It's a note on correct code: a repaired version would teach an agent to remove a feature that works.";

/** The codes whose guide shows no example, each with its reason. */
const NO_EXAMPLE: Readonly<Record<string, string>> = {
	UF4002: CORRECT_CODE,
	UF4003: CORRECT_CODE,
	UF4004: CORRECT_CODE,
	UF4005: CORRECT_CODE,
	UF7001: NOT_A_SOURCE,
	UF7002: NOT_A_SOURCE,
	UF7003: NOT_A_SOURCE,
	UF7004: NOT_A_SOURCE,
	UF7005: NOT_A_SOURCE,
	UF7006: NOT_A_SOURCE,
	UF7007: NOT_A_SOURCE,
	UF7008: NOT_A_SOURCE,
	UF7009: NOT_A_SOURCE,
	UF7010: NOT_A_SOURCE,
	UF8001: "A compiler plugin causes it, and not a component's source.",
	UF9001: COMPILER_LIMIT,
	UF9002: COMPILER_LIMIT,
	UF9003: COMPILER_LIMIT,
};

const HEADINGS = ["## Repair", "## Confirm"];
const HEADINGS_WITH_EXAMPLE = [
	"## Repair",
	"## Example",
	"### Reported",
	"### Repaired",
	"## Confirm",
];

/** A fenced block at the start of a line: its language, its label and its text. */
const BLOCK = /^```(\w+)(?: \[([^\]\n]+)\])?\n([\s\S]*?)^```$/gm;
/** How a guide runs the installed command. A bare `npx` could download another project's package. */
const COMMAND = "npx --no unframework ";

/** Files by the label of their block: a path under `src/`, but for the configuration. */
type Files = Readonly<Record<string, string>>;

interface Guide {
	headings: Array<string>;
	/** The commands under `## Confirm`. */
	confirm: Array<string>;
	reported: Files;
	repaired: Files;
}

function parseGuide(source: string): Guide {
	const headings: Array<string> = source.replaceAll(BLOCK, "").match(/^#+ .*$/gm) ?? [];
	/** The blocks between a heading and the next one the guide has. */
	const blocks = (heading: string) => {
		const start = source.indexOf(`${heading}\n`);
		const next = headings[headings.indexOf(heading) + 1];
		const end = next === undefined ? source.length : source.indexOf(`\n${next}\n`);
		return start === -1 ? [] : [...source.slice(start, end).matchAll(BLOCK)];
	};
	const files = (heading: string) =>
		Object.fromEntries(blocks(heading).map(([, , label, text]) => [label ?? "", text!]));
	return {
		headings,
		confirm: blocks("## Confirm")
			.filter(([, language]) => language === "sh")
			.map(([, , , text]) => text!.trimEnd()),
		reported: files("### Reported"),
		repaired: files("### Repaired"),
	};
}

const roots: Array<string> = [];

afterEach(() => {
	for (const root of roots.splice(0)) {
		rmSync(root, { recursive: true, force: true });
	}
});

/** A throwaway project holding an example's files, with the authoring package installed. */
function project(files: Files): string {
	const root = mkdtempSync(join(tmpdir(), "uf-guide-"));
	roots.push(root);
	for (const [label, text] of Object.entries(files)) {
		const path = join(root, label.startsWith("unframework.config.") ? label : join("src", label));
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, text);
	}
	mkdirSync(join(root, "node_modules/@uxfront"), { recursive: true });
	symlinkSync(PACKAGE, join(root, "node_modules/@uxfront/unframework"), "dir");
	return root;
}

/** What a command reports on a project: each diagnostic as `<severity> <code>`. */
async function report(root: string, command: string): Promise<Array<string>> {
	if (!command.startsWith(COMMAND)) {
		throw new Error(`An example is confirmed with \`${COMMAND}…\`, not \`${command}\`.`);
	}
	const args = command.slice(COMMAND.length).split(" ");
	if (args[0] === "visual") {
		return reportVisual(root);
	}
	let output = "";
	const print = (text: string) => void (output += text);
	const code = await main(args, { cwd: root, stdout: print, stderr: print });
	const found = [...output.matchAll(/^(error|warning|info)\[(UF\d{4})\]/gm)].map(
		([, severity, reported]) => `${severity} ${reported}`,
	);
	// A command that never ran reports no code either, and that must not pass for a repair.
	if (code !== 0 && found.length === 0) {
		throw new Error(`\`${command}\` exited with ${code}:\n${output}`);
	}
	return found;
}

/** `unframework visual`'s own checks of an example's source: the command itself needs a browser. */
async function reportVisual(root: string): Promise<Array<string>> {
	const examples = discoverExamples({ root });
	if (examples.length === 0) {
		throw new Error("`unframework visual` finds no `*.example.uf.tsx` file.");
	}
	const compileErrors = new Map<string, Array<Diagnostic>>();
	const diagnostics = [
		...(await checkExamples(root, examples, compileErrors)),
		...(await readExampleRequirements(root, examples)).diagnostics,
		...[...compileErrors.values()].flat(),
	];
	return diagnostics.map(({ severity, code }) => `${severity} ${code}`);
}

/** Runs an example's confirming command on both versions, and gives the problems it finds. */
async function checkExample(code: string, guide: Guide): Promise<Array<string>> {
	const command = guide.confirm[0]!;
	const reported = await report(project(guide.reported), command);
	const repaired = await report(project(guide.repaired), command);
	return [
		...(reported.some((each) => each.endsWith(code))
			? []
			: [`The reported version doesn't report ${code}: ${reported.join(", ") || "nothing"}.`]),
		...repaired
			.filter((each) => !each.startsWith("info "))
			.map((each) => `The repaired version reports ${each}.`),
	];
}

const guides = [...readGuides(GUIDES)].map(([code, source]) => ({
	code,
	source,
	guide: parseGuide(source),
}));

describe("the repair guides", () => {
	// Every printed diagnostic points to its code's guide, so a missing one is a dead link.
	it("cover every catalogued code", () => {
		const written = new Set(guides.map(({ code }) => code));
		expect([...catalogue.keys()].filter((code) => !written.has(code))).toEqual([]);
	});

	it("lists only catalogued codes as having no example", () => {
		expect(Object.keys(NO_EXAMPLE).filter((code) => !lookup(code))).toEqual([]);
	});

	describe.each(guides)("$code", ({ code, source, guide }) => {
		it("names a catalogued code", () => {
			expect(lookup(code)).toBeDefined();
		});

		it("opens with the catalogue's exact words", () => {
			const entry = lookup(code)!;
			const composed = composeGuide(code, source);
			expect(composed.startsWith(`# ${code} ${entry.name}\n\n`)).toBe(true);
			expect(composed).toContain(`.** ${entry.title}.\n`);
			expect(composed).toContain(
				`\n## What the compiler found\n\n${entry.description.trimEnd()}\n\n## Repair\n`,
			);
		});

		it("has an example, or a reason to have none", () => {
			expect(guide.headings).toEqual(code in NO_EXAMPLE ? HEADINGS : HEADINGS_WITH_EXAMPLE);
		});

		it("gives one confirming command, and never a bare npx", () => {
			expect(guide.confirm).toEqual([expect.stringMatching(/^\S.*$/)]);
			expect(source).not.toMatch(/\bnpx (?!--no )/);
		});
	});

	// Each runs the compiler twice for every target, or TypeScript's checker: seconds on a loaded
	// CI runner.
	it.each(guides.filter(({ guide }) => guide.headings.includes("## Example")))(
		"$code repairs its example",
		{ timeout: 30_000 },
		async ({ code, guide }) => {
			for (const files of [guide.reported, guide.repaired]) {
				expect(Object.keys(files)).not.toEqual([]);
				// Every block of an example is a file, so each one needs its name.
				expect(Object.keys(files)).not.toContain("");
			}
			expect(await checkExample(code, guide)).toEqual([]);
		},
	);
});

describe("an example confirmed with `unframework visual`", { timeout: 30_000 }, () => {
	const visual = (reported: string, repaired: string): Guide => ({
		headings: HEADINGS_WITH_EXAMPLE,
		confirm: [`${COMMAND}visual`],
		reported: { "Demo.example.uf.tsx": reported },
		repaired: { "Demo.example.uf.tsx": repaired },
	});
	const PLAIN = "export default function Demo() {\n  return <p>Hi</p>;\n}\n";

	it.each([
		["UF7011", PLAIN.replace("()", "({ name }: { name: string })")],
		["UF7012", `/** @requires nothing-known */\n${PLAIN}`],
	])("reports %s on the reported version only", async (code, reported) => {
		expect(await checkExample(code, visual(reported, PLAIN))).toEqual([]);
		expect(await checkExample(code, visual(PLAIN, reported))).toEqual([
			`The reported version doesn't report ${code}: nothing.`,
			expect.stringMatching(
				new RegExp(`^The repaired version reports (error|warning) ${code}\\.$`),
			),
		]);
	});

	it("reports a repaired version that doesn't compile", async () => {
		const broken = PLAIN.replace("<p>", '<p className="a">');
		expect(await checkExample("UF3004", visual(broken, broken))).toEqual([
			"The repaired version reports error UF3004.",
		]);
	});
});

describe("a composed guide", () => {
	it("opens with the catalogue's entry, and keeps no formatter marker", () => {
		const source =
			"## Repair\n\n1. Do it:\n\n   <!-- prettier-ignore -->\n   ```sh\n   a\n   ```\n";
		const entry = lookup("UF4002")!;
		expect(composeGuide("UF4002", source)).toBe(
			`# UF4002 sheet-order\n\n**Info.** ${entry.title}.\n\n## What the compiler found\n\n${entry.description}\n\n## Repair\n\n1. Do it:\n\n   \`\`\`sh\n   a\n   \`\`\`\n`,
		);
	});

	it("needs a catalogued code", () => {
		expect(() => composeGuide("UF9999", "")).toThrow("guides/UF9999.md names no code");
	});
});
