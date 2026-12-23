import { mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { ToolchainMessage } from "@unframework.dev/codegen";
import { afterAll, describe, expect, it } from "vitest";

import { MAPPER_FAULTS, withBrokenMapper } from "../../codegen/test/broken-mappers.ts";
import { toolchain } from "../src/toolchain/index.ts";
import {
	corpus,
	emitFormatted,
	emitSource,
	goldenFiles,
	integrationDir,
	packageDir,
	removeScratch,
	sharedModules,
	toolchainDir,
	writeScratch,
} from "./helpers.ts";

const context = { toolchainDir, root: toolchainDir };
/** The check takes about a second; give it room on a loaded machine. */
const checker = { timeout: 60_000 };

afterAll(removeScratch);

/** The declaration a styled golden's sheet import needs, as the toolchain project passes it. */
const SHEETS = join(toolchainDir, "sheets.d.ts");
/** `process.env.NODE_ENV`, which an output's `isDev` check reads and an app declares (ADR-0117). */
const ENVIRONMENT = join(toolchainDir, "environment.d.ts");
/** The declarations of the styling engines' modules, which the styled goldens import (ADR-0064). */
const STYLEFRAME = join(toolchainDir, "../../integration/styleframe.d.ts");
const FIXTURE_ENGINE = join(toolchainDir, "../../integration/fixture-engine.d.ts");

/**
 * Type-checks a golden output with a toolchain tsconfig that extends the real one with
 * `compilerOptions`. The toolchain sits inside the real toolchain directory, so TypeScript and
 * the mapper resolve from it; `tsconfig` is where its tsconfig was.
 */
async function checkWithBrokenToolchain(
	compilerOptions: object,
): Promise<{ results: Map<string, Array<ToolchainMessage>>; tsconfig: string }> {
	const broken = join(toolchainDir, ".uf-tmp", `broken-toolchain-${process.pid}`);
	mkdirSync(broken, { recursive: true });
	try {
		const config = { extends: "../../tsconfig.json", compilerOptions };
		writeFileSync(join(broken, "tsconfig.json"), JSON.stringify(config));
		const [golden] = goldenFiles();
		const tsconfig = join(realpathSync(broken), "tsconfig.json");
		return {
			results: await toolchain.typecheck([golden!], { toolchainDir: broken, root: broken }),
			tsconfig,
		};
	} finally {
		rmSync(broken, { recursive: true, force: true });
	}
}

describe("svelte typecheck", () => {
	it("checks the corpus and an injected error in one run, by file", checker, async () => {
		const golden = goldenFiles();
		expect(golden.length).toBeGreaterThan(0);
		// Each case in a directory of its own, where its sources' outputs import each other.
		const fresh: Array<string> = [];
		for (const { modules, outputDir } of corpus()) {
			const emitted: Record<string, string> = {};
			for (const module of modules) {
				for (const file of await emitFormatted(module)) {
					emitted[file.path] = file.contents;
				}
			}
			// The case's `.ts` modules, which `compile()` copies into the output tree unchanged
			// (ADR-0070), so the types an output imports from them resolve (ADR-0067); and the
			// directory under the corpus, so a package's types resolve as its goldens' do.
			const written = writeScratch({ ...sharedModules(outputDir), ...emitted }, integrationDir);
			fresh.push(...Object.keys(emitted).map((name) => written[name]!));
		}
		const { "Broken.svelte": broken } = writeScratch({
			"Broken.svelte": [
				"<svelte:options runes={true} />",
				"",
				'<script lang="ts">',
				'  const count: number = "one";',
				"</script>",
				"",
				"<p>{greet(count)}</p>",
				'<img src="/a.png" />',
				"",
			].join("\n"),
		});

		const clean = [...golden, ...fresh, SHEETS, ENVIRONMENT, STYLEFRAME, FIXTURE_ENGINE];
		const results = await toolchain.typecheck([...clean, broken!], context);

		expect([...results.keys()].toSorted()).toEqual([...clean, broken!].toSorted());
		for (const path of clean) {
			expect(results.get(path), path).toEqual([]);
		}
		// The `<img>` without `alt` is the Svelte compiler's warning, which L3 reports: not a type.
		expect(results.get(broken!)).toEqual([
			{
				message: "Type 'string' is not assignable to type 'number'.",
				line: 4,
				column: 9,
				code: "TS2322",
			},
			{ message: "Cannot find name 'greet'.", line: 7, column: 5, code: "TS2304" },
		]);
	});

	it(
		"infers a generic whose constraint holds both quote kinds, from single-quoted generics",
		checker,
		async () => {
			// ADR-0068: the `generics` attribute is single-quoted where its text holds a double quote,
			// and a `'` in a literal is `\u0027`, which names the same type.
			const pick = await emitSource(
				[
					"export default function Pick<T extends \"don't\" | 'b' | `it's`>({ value }: { value: T }) {",
					"  return <p>{value}</p>;",
					"}",
				].join("\n"),
				{ format: true },
			);
			const paths = writeScratch({
				[pick.path]: pick.contents,
				"Use.svelte": [
					'<script lang="ts">',
					'  import Pick from "./Pick.svelte";',
					"</script>",
					"",
					`<Pick value="don't" />`,
					'<Pick value="b" />',
					`<Pick value="it's" />`,
					'<Pick value="c" />',
					"",
				].join("\n"),
			});
			const results = await toolchain.typecheck(Object.values(paths), context);
			expect(results.get(paths["Pick.svelte"]!)).toEqual([]);
			expect(results.get(paths["Use.svelte"]!)?.map(({ code, line }) => ({ code, line }))).toEqual([
				{ code: "TS2322", line: 8 },
			]);
		},
	);

	it("leaves the Svelte compiler's warnings to L3", checker, async () => {
		const contents =
			'<svelte:options runes={true} />\n\n<div tabindex="1">a</div>\n<img src="/a.png" />\n';
		const { "A11y.svelte": a11y } = writeScratch({ "A11y.svelte": contents });
		const compiled = await toolchain.frameworkCompile([{ path: a11y!, contents }], context);
		const codes = compiled.get(a11y!)!.warnings.map((warning) => warning.code ?? "");
		expect(codes.toSorted((a, b) => a.localeCompare(b))).toEqual([
			"a11y_missing_attribute",
			"a11y_no_noninteractive_tabindex",
			"a11y_positive_tabindex",
		]);
		expect(await toolchain.typecheck([a11y!], context)).toEqual(new Map([[a11y!, []]]));
	});

	// L3 reports it too, but a file the checker could not read must not pass L4 unchecked.
	it("reports a file svelte2tsx cannot parse", checker, async () => {
		const { "Unparsable.svelte": unparsable } = writeScratch({
			"Unparsable.svelte": "<svelte:options runes={true} />\n\n<p>Hello</span>\n",
		});
		const results = await toolchain.typecheck([unparsable!], context);
		expect(results.get(unparsable!)).toEqual([
			expect.objectContaining({ line: 3, code: expect.any(String) }),
		]);
	});

	it("reports an error in a file a checked file imports, under that file", checker, async () => {
		const { "Uses.svelte": uses, "helper.ts": helper } = writeScratch({
			"helper.ts": 'export const count: number = "one";\n',
			"Uses.svelte": [
				"<svelte:options runes={true} />",
				"",
				'<script lang="ts">',
				'  import { count } from "./helper";',
				"</script>",
				"",
				"<p>{count}</p>",
				"",
			].join("\n"),
		});
		const results = await toolchain.typecheck([uses!], context);
		expect(results.get(uses!)).toEqual([]);
		const others = [...results.keys()].filter((key) => key !== uses);
		expect(others.map((key) => realpathSync(key))).toEqual([realpathSync(helper!)]);
		expect(results.get(others[0]!)).toEqual([
			{
				message: "Type 'string' is not assignable to type 'number'.",
				line: 1,
				column: 14,
				code: "TS2322",
			},
		]);
	});

	it("reports a broken toolchain tsconfig against that tsconfig", checker, async () => {
		const { results, tsconfig } = await checkWithBrokenToolchain({ notAnOption: true });
		expect(results.get(tsconfig)).toEqual([
			expect.objectContaining({
				message: "Unknown compiler option 'notAnOption'.",
				code: "TS5023",
			}),
		]);
	});

	it("reports an error without a file against the tsconfig the run used", checker, async () => {
		// No standard library: the global types go missing.
		const { results } = await checkWithBrokenToolchain({ lib: [], noLib: true });
		const runs = [...results.keys()].filter((key) =>
			/\/\.uf-tmp\/typecheck-[^/]+\/tsconfig\.json$/.test(key),
		);
		expect(runs).toHaveLength(1);
		expect(results.get(runs[0]!)).toContainEqual(
			expect.objectContaining({ message: "Cannot find global type 'Array'.", code: "TS2318" }),
		);
	});

	it("checks a file under node_modules, which svelte-check skips", checker, async () => {
		const root = join(packageDir, ".uf-tmp", `node_modules-${process.pid}`);
		const directory = join(root, "node_modules", "pkg");
		mkdirSync(directory, { recursive: true });
		try {
			const hidden = join(directory, "Hidden.svelte");
			writeFileSync(
				hidden,
				'<script lang="ts">\n  const n: number = "s";\n</script>\n\n<p>{n}</p>\n',
			);
			expect((await toolchain.typecheck([hidden], context)).get(hidden)).toEqual([
				expect.objectContaining({ line: 2, code: "TS2322" }),
			]);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	// `svelte` declares every `*.svelte` module, so tsc accepts each of these (ADR-0173).
	it("reports every import of a .svelte file that does not exist", checker, async () => {
		const script = [
			'import Default from "./Default.svelte";',
			'import type Type from "./Type.svelte";',
			'import "./Bare.svelte";',
			'export { default as Named } from "./Named.svelte";',
			'export * from "./Star.svelte";',
			'export type Queried = import("./Queried.svelte").default;',
			'export const lazy = () => import("./Lazy.svelte");',
			'import Aliased from "$lib/Aliased.svelte";',
			'import Packaged from "no-package/Packaged.svelte";',
			// Both exist: a component, and a composable's module by its name without `.ts` (ADR-0069).
			'import Real from "./Real.svelte";',
			'import { useToggle } from "./useToggle.svelte";',
			'export const text = "./NotImported.svelte";',
			"export { Default, Aliased, Packaged, Real, useToggle, type Type };",
			"",
		].join("\n");
		const files = writeScratch({
			"Real.svelte": "<svelte:options runes={true} />\n\n<p>real</p>\n",
			"useToggle.svelte.ts": "export function useToggle() {\n  return $state({ on: false });\n}\n",
			"module.ts": script,
			"runes.svelte.ts": script,
			"helper.ts": 'import Gone from "./HelperGone.svelte";\nexport const helper = Gone;\n',
			"Uses.svelte": [
				'<script lang="ts">',
				'  import Missing from "./Missing.svelte";',
				'  import { helper } from "./helper";',
				"</script>",
				"",
				"<Missing />{typeof helper}",
				'<button onclick={() => import("./Handler.svelte")}>load</button>',
				'{#await import(/* later */ "./Commented.svelte") then loaded}{loaded}{/await}',
				"",
			].join("\n"),
		});
		// Not `helper.ts`, which only `Uses.svelte` reaches.
		const { "helper.ts": helper, ...given } = files;
		const results = await toolchain.typecheck(Object.values(given), context);
		const found = (path: string) =>
			results
				.get(path)
				?.map(({ code, line, column }) => `${code} ${line}:${column}`)
				.toSorted();
		const expected = [
			"TS2307 1:21",
			"TS2307 2:23",
			"TS2307 4:34",
			"TS2307 5:15",
			"TS2307 6:30",
			"TS2307 7:34",
			"TS2307 8:21",
			"TS2307 9:22",
			"TS2882 3:8",
		];
		expect(found(files["module.ts"]!)).toEqual(expected);
		expect(found(files["runes.svelte.ts"]!)).toEqual(expected);
		expect(found(files["Real.svelte"]!)).toEqual([]);
		expect(found(files["useToggle.svelte.ts"]!)).toEqual([]);
		expect(found(files["Uses.svelte"]!)).toEqual(["TS2307 2:23", "TS2307 7:31", "TS2307 8:28"]);
		const others = [...results].filter(([path]) => !Object.values(given).includes(path));
		expect(others.map(([path, messages]) => [realpathSync(path), messages])).toEqual([
			[
				realpathSync(helper!),
				[
					{
						message:
							"Cannot find module './HelperGone.svelte' or its corresponding type declarations.",
						line: 1,
						column: 18,
						code: "TS2307",
					},
				],
			],
		]);
	});

	it("reports a missing .svelte file once for each import of it", checker, async () => {
		const { "Twice.svelte": twice, "unread.ts": unread } = writeScratch({
			"Twice.svelte": [
				'<script lang="ts">',
				'  // was: import A from "./Gone.svelte"',
				'  import A from "./Gone.svelte";',
				'  import type B from "./Gone.svelte";',
				'  const load = () => import("./Gone.svelte");',
				'  import /* bare */ "./Gone.svelte";',
				'  import {} from "./Gone.svelte";',
				"  const quoted = 'import A from \"./Gone.svelte\"';",
				"</script>",
				"",
				'<!-- import A from "./Gone.svelte" -->',
				"<A />{load}{quoted}",
				"",
			].join("\n"),
			// Svelte's parser ends the script at the string, so the error has no position.
			"unread.ts":
				'export const tag = "</script>";\nexport { default as A } from "./Gone.svelte";\nexport { default as B } from "./Gone.svelte";\n',
		});
		const results = await toolchain.typecheck([twice!, unread!], context);
		const message = "Cannot find module './Gone.svelte' or its corresponding type declarations.";
		expect(results.get(twice!)).toEqual([
			{ message, line: 3, column: 17, code: "TS2307" },
			{ message, line: 4, column: 22, code: "TS2307" },
			{ message, line: 5, column: 29, code: "TS2307" },
			{
				message:
					"Cannot find module or type declarations for side-effect import of './Gone.svelte'.",
				line: 6,
				column: 21,
				code: "TS2882",
			},
			{ message, line: 7, column: 18, code: "TS2307" },
		]);
		expect(results.get(unread!)).toEqual([{ message, code: "TS2307" }]);
	});

	it("knows the runes in a run over a .svelte.ts module alone", checker, async () => {
		const { "useCount.svelte.ts": module } = writeScratch({
			"useCount.svelte.ts": "export function useCount() {\n  return $state({ count: 0 });\n}\n",
		});
		expect(await toolchain.typecheck([module!], context)).toEqual(new Map([[module!, []]]));
	});

	it.each(MAPPER_FAULTS)(
		"reports $code when the check cannot start: the mapper $fault",
		checker,
		async (fault) => {
			const { "Clean.svelte": clean } = writeScratch({ "Clean.svelte": "<p>clean</p>\n" });
			const results = await withBrokenMapper(toolchainDir, ".svelte", fault, (broken) =>
				toolchain.typecheck([clean!], { toolchainDir: broken, root: broken }),
			);
			expect([...results.values()].flat().map(({ code }) => code)).toContain(fault.code);
		},
	);

	it("rejects when a listed file does not exist", async () => {
		const missing = join(toolchainDir, ".uf-tmp", "Missing.svelte");
		await expect(toolchain.typecheck([missing], context)).rejects.toThrow(
			`typecheck received files that do not exist:\n${missing}`,
		);
	});

	it("rejects a check over no files, before starting anything", async () => {
		await expect(
			toolchain.typecheck([], { toolchainDir: "/nonexistent", root: "/nonexistent" }),
		).rejects.toThrow("typecheck received no files: a check over nothing proves nothing.");
	});
});
