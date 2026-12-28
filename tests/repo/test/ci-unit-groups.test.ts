import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { packages, root } from "./workspace.ts";

interface Group {
	name: string;
	selected: Array<string>;
	excluded: Array<string>;
}

/** The groups of ci.yml's `unit` job, each with the packages its turbo filters name. */
function unitGroups(): Array<Group> {
	const workflow = readFileSync(join(root, ".github", "workflows", "ci.yml"), "utf8");
	const job = /^ {2}unit:\n(?: {4}.*\n|\n)+/m.exec(workflow)?.[0] ?? "";
	return [...job.matchAll(/^ {10}- group: (.+)\n((?: {12}.*\n| {10}#.*\n)+)/gm)].map(
		([, name = "", body = ""]) => {
			const filters = [...body.matchAll(/--filter='?(!?)([^'\s]+)/g)];
			return {
				name,
				selected: filters.filter((filter) => !filter[1]).map((filter) => filter[2]!),
				excluded: filters.filter((filter) => filter[1]).map((filter) => filter[2]!),
			};
		},
	);
}

/** Whether turbo's filter <pattern>, a name or a name with `*`, matches the package <name>. */
function matches(pattern: string, name: string): boolean {
	const source = pattern.split("*").map((part) => part.replaceAll(/[.\\/]/g, "\\$&"));
	return new RegExp(`^${source.join(".*")}$`).test(name);
}

/** The names of the groups that run the package <name>. A group of exclusions runs the rest. */
function groupsOf(name: string): Array<string> {
	return unitGroups()
		.filter(
			({ selected, excluded }) =>
				(selected.length === 0 || selected.some((pattern) => matches(pattern, name))) &&
				!excluded.some((pattern) => matches(pattern, name)),
		)
		.map((group) => group.name);
}

describe("CI's unit test groups", () => {
	it.each(packages().map(({ manifest }) => String(manifest.name)))("run %s once", (name) => {
		expect(groupsOf(name)).toHaveLength(1);
	});

	it.each(["@unframework.dev/new-package", "@unframework.dev/target-new"])(
		"run %s, which no group names, in core",
		(name) => {
			expect(groupsOf(name)).toEqual(["core"]);
		},
	);

	it("leave the integration corpus to its own jobs", () => {
		expect(groupsOf("@unframework.dev/integration")).toEqual([]);
	});
});
