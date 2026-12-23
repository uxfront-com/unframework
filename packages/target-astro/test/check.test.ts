import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { MAPPER_FAULTS, withBrokenMapper } from "../../codegen/test/broken-mappers.ts";
import { astroTypecheck } from "../src/toolchain/check.ts";
import { scratchDirectory } from "./astro.ts";
import { goldenAstroFiles, integrationRoot, toolchainDir } from "./workspace.ts";

const context = { toolchainDir, root: integrationRoot };
const scratch = scratchDirectory("check");
afterAll(() => scratch.remove());

function write(name: string, contents: string): string {
	const path = join(scratch.path, name);
	writeFileSync(path, contents);
	return path;
}

/**
 * Runs `check` with a toolchain directory of its own inside the real one, so TypeScript and the
 * mapper resolve as installed there, with `config` for its tsconfig, or none.
 */
async function withToolchain(
	config: object | undefined,
	check: (directory: string) => Promise<void>,
): Promise<void> {
	mkdirSync(join(toolchainDir, ".uf-tmp"), { recursive: true });
	const directory = mkdtempSync(join(toolchainDir, ".uf-tmp", "test-"));
	try {
		if (config) {
			writeFileSync(join(directory, "tsconfig.json"), JSON.stringify(config));
		}
		await check(directory);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
}

describe("the type check over Astro output (L4)", { timeout: 60_000 }, () => {
	it("passes every golden output, in one run, with an entry per file", async () => {
		// With what the harness passes: the sheets', `import.meta.env`'s and the styling engines'
		// modules' declarations (ADR-0063, ADR-0117, ADR-0064).
		const files = [
			...goldenAstroFiles().map((golden) => golden.path),
			join(toolchainDir, "sheets.d.ts"),
			join(toolchainDir, "environment.d.ts"),
			join(toolchainDir, "../../integration/styleframe.d.ts"),
			join(toolchainDir, "../../integration/fixture-engine.d.ts"),
		];
		const results = await astroTypecheck(files, context);
		expect([...results]).toEqual(files.map((file) => [file, []]));
	});

	it("reports each type error against its own file, in TypeScript's words", async () => {
		const clean = write("Clean.astro", '<p class="greeting">Hello, world!</p>\n');
		const script = write("Script.astro", '---\nconst n: number = "s";\n---\n\n<p>{n}</p>\n');
		const template = write("Template.astro", "<p>{greet()}</p>\n");
		const results = await astroTypecheck([clean, script, template], context);
		expect(Object.fromEntries(results)).toEqual({
			[clean]: [],
			[script]: [
				{
					message: "Type 'string' is not assignable to type 'number'.",
					line: 2,
					column: 7,
					code: "TS2322",
				},
			],
			[template]: [{ message: "Cannot find name 'greet'.", line: 1, column: 5, code: "TS2304" }],
		});
	});

	it("leaves out hints, which are editor suggestions", async () => {
		const unused = write("Unused.astro", "---\nconst unused = 1;\n---\n\n<p>x</p>\n");
		expect(await astroTypecheck([unused], context)).toEqual(new Map([[unused, []]]));
	});

	it("removes its temporary tsconfig", async () => {
		const clean = write("Tidy.astro", "<p>tidy</p>\n");
		await withToolchain({ extends: "../../tsconfig.json" }, async (directory) => {
			await astroTypecheck([clean], { toolchainDir: directory, root: directory });
			expect(readdirSync(join(directory, ".uf-tmp"))).toEqual([]);
		});
	});

	it.each(MAPPER_FAULTS)(
		"reports $code when the check cannot start: the mapper $fault",
		async (fault) => {
			const clean = write("Unmapped.astro", "<p>clean</p>\n");
			const results = await withBrokenMapper(toolchainDir, ".astro", fault, (broken) =>
				astroTypecheck([clean], { toolchainDir: broken, root: broken }),
			);
			expect([...results.values()].flat().map(({ code }) => code)).toContain(fault.code);
		},
	);

	it("reports a file Astro's compiler cannot parse", async () => {
		const unparsable = write("Unparsable.astro", "<p>\n  {1\n</p>\n");
		const results = await astroTypecheck([unparsable], context);
		expect(results.get(unparsable)).toContainEqual(
			expect.objectContaining({ code: "astro1000", line: expect.any(Number) }),
		);
	});

	it("rejects when the toolchain has no TypeScript 7", async () => {
		const empty = mkdtempSync(join(tmpdir(), "uf-astro-toolchain-"));
		try {
			writeFileSync(join(empty, "tsconfig.json"), "{}\n");
			const clean = write("NoChecker.astro", "<p>x</p>\n");
			await expect(astroTypecheck([clean], { toolchainDir: empty, root: empty })).rejects.toThrow(
				`TypeScript 7 is not installed for the toolchain directory ${empty}, as @typescript/native.`,
			);
		} finally {
			rmSync(empty, { recursive: true, force: true });
		}
	});

	it("rejects a TypeScript 6 installed as @typescript/native", async () => {
		const toolchain = mkdtempSync(join(tmpdir(), "uf-astro-toolchain-"));
		const directory = join(toolchain, "node_modules/@typescript/native");
		try {
			writeFileSync(join(toolchain, "tsconfig.json"), "{}\n");
			mkdirSync(directory, { recursive: true });
			writeFileSync(
				join(directory, "package.json"),
				'{ "name": "typescript", "version": "6.0.3" }',
			);
			const clean = write("Typescript6.astro", "<p>x</p>\n");
			await expect(
				astroTypecheck([clean], { toolchainDir: toolchain, root: toolchain }),
			).rejects.toThrow(/Expected TypeScript 7 \(tsgo\) for .*, found 6\.0\.3/);
		} finally {
			rmSync(toolchain, { recursive: true, force: true });
		}
	});

	it("rejects when the toolchain has no tsconfig.json", async () => {
		const clean = write("NoConfig.astro", "<p>x</p>\n");
		await withToolchain(undefined, (directory) =>
			expect(astroTypecheck([clean], { toolchainDir: directory, root: directory })).rejects.toThrow(
				`${join(directory, "tsconfig.json")} does not exist`,
			),
		);
	});

	it("reports a toolchain tsconfig that does not parse", async () => {
		const config = { extends: "../../tsconfig.json", compilerOptions: { notAnOption: true } };
		const clean = write("BrokenConfig.astro", "<p>x</p>\n");
		await withToolchain(config, async (directory) => {
			const results = await astroTypecheck([clean], {
				toolchainDir: directory,
				root: integrationRoot,
			});
			expect(Object.fromEntries(results)).toEqual({
				[clean]: [],
				[join(directory, "tsconfig.json")]: [
					{
						message: "Unknown compiler option 'notAnOption'.",
						line: 1,
						column: expect.any(Number),
						code: "TS5023",
					},
				],
			});
		});
	});

	it("reports a tsconfig whose base is missing, against a file of its own", async () => {
		const clean = write("MissingBase.astro", "<p>x</p>\n");
		await withToolchain({ extends: "./missing.json" }, async (directory) => {
			const results = await astroTypecheck([clean], {
				toolchainDir: directory,
				root: integrationRoot,
			});
			const others = [...results].filter(([path]) => path !== clean).flatMap(([, all]) => all);
			expect(others).toContainEqual(
				expect.objectContaining({
					message: expect.stringContaining("missing.json"),
					code: expect.stringMatching(/^TS\d+$/),
				}),
			);
		});
	});

	it("rejects a missing file instead of reporting it clean", async () => {
		const missing = join(scratch.path, "Missing.astro");
		await expect(astroTypecheck([missing], context)).rejects.toThrow(
			`typecheck received files that do not exist:\n${missing}`,
		);
	});

	it("rejects a relative path", async () => {
		await expect(astroTypecheck(["Hello.astro"], context)).rejects.toThrow(
			"typecheck needs absolute paths, got: Hello.astro",
		);
	});

	it("rejects a check over no files", async () => {
		await expect(astroTypecheck([], context)).rejects.toThrow(
			"typecheck received no files: a check over nothing proves nothing.",
		);
	});
});
