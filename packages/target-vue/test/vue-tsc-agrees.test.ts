// Vue users run vue-tsc, and L4 runs Vue's content mapper (ADR-0174). This holds the two together:
// vue-tsc accepts every golden Vue output, and rejects each misuse fixture on the line its
// directive expects. The codes may differ (`fallthrough/rest/MisuseProp.vue`), so only lines count.
// It also catches what the mapper can't report inside an output that only wraps a component: a prop
// that component requires.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { resolveToolBin, runChecker } from "@unframework.dev/codegen/toolchain-node";
import { expect, it } from "vitest";

import { AMBIENT, goldenFiles, goldenModules, toolchainDir } from "./helpers.ts";

/** The hand-written consumers of the outputs (ADR-0059). */
const consumers = readdirSync(join(toolchainDir, "consumers"), {
	recursive: true,
	encoding: "utf8",
})
	.filter((path) => path.endsWith(".vue"))
	.map((path) => join(toolchainDir, "consumers", path));

/** Where each `@uf-expect` directive wants an error, as `path:line`: on the line after it. */
function expectedLines(path: string): Array<string> {
	return readFileSync(path, "utf8")
		.split("\n")
		.flatMap((line, index) => (line.includes("@uf-expect") ? [`${path}:${index + 2}`] : []));
}

it("vue-tsc accepts every output and rejects every misuse", { timeout: 60_000 }, async () => {
	const outputs = [...goldenFiles(), ...goldenModules()];
	const expected = consumers.flatMap(expectedLines);
	expect(outputs.length).toBeGreaterThan(0);
	expect(expected.length).toBeGreaterThan(0);

	const run = await runChecker(
		toolchainDir,
		resolveToolBin(toolchainDir, "vue-tsc", "vue-tsc"),
		[...outputs, ...consumers, ...AMBIENT],
		(tsconfig) => ["--noEmit", "--pretty", "false", "-p", tsconfig],
	);

	// An indented line goes on with the message before it. Any other line is an error of its own,
	// and one with no place, like a broken tsconfig's, stays as printed and fails the comparison.
	const reported = run.stdout
		.split(/\r?\n/)
		.filter((line) => /^\S/.test(line))
		.map((line) => {
			const [, path, row] = /^(.+)\((\d+),\d+\): error /.exec(line) ?? [];
			return path ? `${resolve(run.cwd, path)}:${row}` : line;
		});
	expect([...new Set(reported)].toSorted()).toEqual(expected.toSorted());
});
