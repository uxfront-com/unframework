// The Angular page projects' last setup file (ADR-0142): reports the Angular component IDs of the
// spec file's case to `ufComponentIds`, which fails the file when one collides with another
// case's (`component-ids.ts`). The spec has loaded most of the case's sources already, so the
// import here costs little, and it covers a source the spec reaches only through another.
import { beforeAll, inject } from "vitest";
import { commands } from "vitest/browser";

import type { LoadedComponent } from "./component-ids.ts";

const sources = import.meta.glob<Record<string, unknown>>("../cases/**/*.uf.tsx");

const CASES = "../cases/";

/** The case a spec file belongs to: its directory, relative to the cases directory. */
function caseOf(file: string, casesDir: string): string {
	const normalized = file.replaceAll("\\", "/");
	const root = `${casesDir.replaceAll("\\", "/").replace(/\/$/, "")}/`;
	return normalized.slice(root.length, normalized.lastIndexOf("/"));
}

/** The Angular components a module exports, each class once. */
function componentsOf(source: string, module: Record<string, unknown>): Array<LoadedComponent> {
	const seen = new Set<unknown>();
	return Object.values(module).flatMap((value) => {
		if (typeof value !== "function" || !Object.hasOwn(value, "ɵcmp") || seen.has(value)) {
			return [];
		}
		seen.add(value);
		const definition = "ɵcmp" in value ? value.ɵcmp : undefined;
		if (typeof definition !== "object" || definition === null || !("id" in definition)) {
			throw new Error(`${source}: ${value.name} has a component definition without an ID.`);
		}
		return [{ source, name: value.name, id: String(definition.id) }];
	});
}

// The first parameter is the file's fixtures, a destructuring pattern.
// oxlint-disable-next-line no-empty-pattern
beforeAll(async ({}, suite) => {
	const caseId = caseOf(suite.file.filepath, inject("ufHarness").casesDir);
	// A case the target has no output for, or cannot compile yet, loads a stand-in, which no
	// Angular component backs (harness/no-output.ts).
	if (
		Object.hasOwn(inject("ufNoOutput"), caseId) ||
		Object.hasOwn(inject("ufStandIn") ?? {}, caseId)
	) {
		return;
	}
	const prefix = `${CASES}${caseId}/`;
	const keys = Object.keys(sources)
		.filter((key) => key.startsWith(prefix) && !key.slice(prefix.length).includes("/"))
		.sort();
	const components = (
		await Promise.all(
			keys.map(async (key) => componentsOf(key.slice(CASES.length), await sources[key]!())),
		)
	).flat();
	const { message } = await commands.ufComponentIds({ components });
	if (message !== undefined) {
		throw new Error(message);
	}
});
