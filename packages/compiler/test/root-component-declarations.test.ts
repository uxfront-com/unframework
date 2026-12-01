// What a consumer passes a component and its root component declares itself passes on to that
// declaration on every target (ADR-0130): the corpus's two cases compile to all of them, and
// report only that Astro drops what needs `interactivity`.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { compile, createFileResolver, TARGET_NAMES } from "../src/index.ts";

/** A corpus case's directory, from which its main source and the modules it imports are read. */
const caseDir = (name: string) =>
	fileURLToPath(new URL(`../../../tests/integration/cases/fallthrough/${name}`, import.meta.url));

describe("a root component's own declarations, passed to the component that renders it", () => {
	it.each([
		["root-component-declarations", "Toolbar.uf.tsx"],
		["root-component-own-values", "Panel.uf.tsx"],
	])("compiles %s on every target, Astro dropping its listeners", async (name, main) => {
		const root = caseDir(name);
		const resolve = createFileResolver({
			root,
			readFile: (path) => readFile(path, "utf8").catch(() => undefined),
		});
		const result = await compile(await readFile(`${root}/${main}`, "utf8"), {
			filename: main,
			targets: TARGET_NAMES,
			resolve,
		});
		const { diagnostics } = result;
		expect(diagnostics).not.toEqual([]);
		expect(diagnostics.map(({ code, severity, target }) => [code, severity, target])).toEqual(
			diagnostics.map(() => ["UF4001", "info", "astro"]),
		);
		for (const target of TARGET_NAMES) {
			expect(result.outputs[target], target).not.toEqual([]);
		}
	});
});
