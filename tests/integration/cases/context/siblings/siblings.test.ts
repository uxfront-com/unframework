// context/siblings: a provider's value reaches only what it renders, never a sibling's children or
// a child outside it, though the siblings' awaits settle in the other order than they render in
// (ADR-0054, ADR-0143).
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Palette from "./Palette.uf.tsx";

describeTargets("context/siblings", () => {
	it("gives each child its own provider's value", { requires: ["context"] }, async () => {
		const view = await mount(Palette);
		await view.expectParity("initial");
		await expect.element(view.getByText("First: red")).toBeVisible();
		await expect.element(view.getByText("Second: blue")).toBeVisible();
		await expect.element(view.getByText("Outside: none")).toBeVisible();
	});
});
