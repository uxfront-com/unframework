// Angular component IDs across the corpus (component-ids.ts, ADR-0142): which reports collide.
import type { HarnessContext } from "@unframework.dev/testing/node";
import { describe, expect, it } from "vitest";

import { checksComponentIds, registerComponentIds, ufComponentIds } from "./component-ids.ts";
import type { LoadedComponent } from "./component-ids.ts";

const control: LoadedComponent = {
	source: "fallthrough/change-listeners/CheckControl.uf.tsx",
	name: "CheckControl",
	id: "c123",
};

/** A command context for a project of a run. */
function project(name: string, runId: string) {
	return {
		project: {
			name,
			getProvidedContext: () => ({
				target: "angular",
				ufHarness: { runId } as HarnessContext,
			}),
		},
	};
}

describe("component ids", () => {
	it("fails a component of another source with the same ID, naming both", () => {
		const registry = new Map();
		expect(registerComponentIds(registry, [control])).toEqual([]);
		const [message, ...rest] = registerComponentIds(registry, [
			{ ...control, source: "fallthrough/rest-own-listener/CheckControl.uf.tsx" },
		]);
		expect(rest).toEqual([]);
		expect(message).toContain("CheckControl (fallthrough/rest-own-listener/CheckControl.uf.tsx)");
		expect(message).toContain("CheckControl (fallthrough/change-listeners/CheckControl.uf.tsx)");
		expect(message).toContain("c123");
		expect(message).toContain("NG0912");
	});

	it("fails another class of the same source with the same ID", () => {
		const registry = new Map();
		registerComponentIds(registry, [control]);
		expect(registerComponentIds(registry, [{ ...control, name: "Other" }])).toHaveLength(1);
	});

	it("passes the same component reported again, and components with other IDs", () => {
		const registry = new Map();
		registerComponentIds(registry, [control]);
		expect(
			registerComponentIds(registry, [
				control,
				{ ...control, source: "forms/check/CheckInput.uf.tsx", name: "CheckInput", id: "c456" },
			]),
		).toEqual([]);
	});

	it("keeps one registry per run and project", () => {
		const other = { components: [{ ...control, source: "forms/other/CheckControl.uf.tsx" }] };
		expect(ufComponentIds(project("browser:angular", "run-a"), { components: [control] })).toEqual(
			{},
		);
		expect(ufComponentIds(project("hydrate:angular", "run-a"), other)).toEqual({});
		expect(ufComponentIds(project("browser:angular", "run-b"), other)).toEqual({});
		expect(ufComponentIds(project("browser:angular", "run-a"), other).message).toContain(
			"forms/other/CheckControl.uf.tsx",
		);
	});

	it("checks Angular's page projects, but in a canary run", () => {
		expect(checksComponentIds("angular", { canary: null })).toBe(true);
		expect(checksComponentIds("vue", { canary: null })).toBe(false);
		// A canary corrupts components' shapes on purpose: L8-render-nothing gives every template
		// one empty element, so same-named components with the same props share an ID.
		expect(checksComponentIds("angular", { canary: "L8-render-nothing" })).toBe(false);
	});
});
