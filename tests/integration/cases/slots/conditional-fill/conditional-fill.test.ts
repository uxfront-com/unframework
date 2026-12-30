// slots/conditional-fill: a fill whose content is a condition renders the component's own slot
// in a branch (ADR-0054). On Qwik the slot's call returns a promise, where a render prop returns
// `JSXOutput`, so each such fill has to stay typed whichever branch holds the call.
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import Search from "./Search.uf.tsx";

const LISTINGS = ["Else", "Then", "And", "Element", "Nested"];

describeTargets("slots/conditional-fill", () => {
	it("renders the parent's fill in the branch that calls the slot", async () => {
		const view = await mountScenario(Search, "filled");
		await view.expectParity("filled");
		for (const name of LISTINGS) {
			await expect.element(view.getByRole("region", { name })).toHaveTextContent("Add a row");
		}
		await expect.element(view.getByRole("emphasis")).toHaveTextContent("Add a row");
	});

	it("renders the slot's fallback where the parent gives no fill", async () => {
		const view = await mountScenario(Search, "empty");
		await view.expectParity("empty");
		for (const name of LISTINGS) {
			await expect.element(view.getByRole("region", { name })).toHaveTextContent("No rows");
		}
	});

	it("renders the other branch when the condition turns", async () => {
		const view = await mountScenario(Search, "searching");
		await view.expectParity("searching");
		for (const name of ["Else", "Then", "Element", "Nested"]) {
			await expect.element(view.getByRole("region", { name })).toHaveTextContent("None");
		}
		await expect.element(view.getByRole("region", { name: "And" })).toHaveTextContent("");
		expect(view.getByText("Add a row").elements()).toHaveLength(0);
	});
});
