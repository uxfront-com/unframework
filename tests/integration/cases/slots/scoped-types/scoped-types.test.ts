// slots/scoped-types: a scoped slot's props keep the types the slot declares in every output.
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import Panel from "./Panel.uf.tsx";

describeTargets("slots/scoped-types", () => {
	it("renders the fills", async () => {
		const view = await mountScenario(Panel, "initial");
		await view.expectParity("initial");
		await expect.element(view.getByRole("link")).toBeVisible();
	});

	it("updates the fills in place", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(Panel, "initial");
		const link = view.getByRole("link").element();
		await view.user.click(view.getByRole("button", { name: "Grow" }));
		await view.expectParity("grown");
		await expect.element(view.getByRole("link", { name: "20px x 20" })).toBeVisible();
		expect(view.getByRole("link").element()).toBe(link);
	});
});
