// dynamic/mixed-default-slot: `<component is>` chooses between a component that renders its
// default slot in each row of a list and one that renders it once (ADR-0128). The fill renders
// in each place of whichever renders. On Qwik the first takes the fill as `default$` and the
// second projects it, so each candidate is a tag of its own, with only the fill it takes.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Switcher from "./Switcher.uf.tsx";

describeTargets("dynamic/mixed-default-slot", () => {
	it("renders the fill once in the component that renders it once", async () => {
		const view = await mount(Switcher);
		await view.expectParity("initial");
		await expect.element(view.getByRole("paragraph")).toHaveTextContent("one, two fill");
		expect(view.getByText("fill").elements()).toHaveLength(1);
		expect(view.getByText("fill").element().closest(".plain")).not.toBeNull();
	});

	it("renders the fill in each row once it switches", { requires: ["interactivity"] }, async () => {
		const view = await mount(Switcher);
		await view.user.click(view.getByRole("button", { name: "Switch" }));
		await view.expectParity("swapped");
		const items = view.getByRole("list", { name: "Rows" }).getByRole("listitem");
		expect(items.elements()).toHaveLength(2);
		for (let index = 0; index < 2; index++) {
			await expect.element(items.nth(index).getByText("fill")).toBeVisible();
		}
		expect(view.getByText("fill").elements()).toHaveLength(2);
	});
});
