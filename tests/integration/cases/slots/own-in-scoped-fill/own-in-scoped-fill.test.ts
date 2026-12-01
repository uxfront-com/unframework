// slots/own-in-scoped-fill: a component renders its own slots inside its child's scoped fills of
// the slots of the same names (ADR-0054). On Svelte, each fill is a snippet named like its slot,
// `children` for the default one, so the component reads its own under another name.
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import Shelf from "./Shelf.uf.tsx";

describeTargets("slots/own-in-scoped-fill", () => {
	it("renders the parent's fills inside the child's fills", async () => {
		const view = await mountScenario(Shelf, "filled");
		await view.expectParity("filled");
		await expect.element(view.getByText("Own text")).toBeVisible();
		await expect.element(view.getByText("Own hint")).toBeVisible();
		expect(view.getByText("Filled").elements()).toHaveLength(0);
	});

	it("renders the fallbacks, which read the fills' props, where the parent gives none", async () => {
		const view = await mountScenario(Shelf, "empty");
		await view.expectParity("empty");
		await expect.element(view.getByText("Empty")).toBeVisible();
		await expect.element(view.getByText("empty", { exact: true })).toBeVisible();
	});
});
