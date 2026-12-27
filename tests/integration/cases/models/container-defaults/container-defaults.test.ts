// models/container-defaults: a child's models default to an array and an object (ADR-0054). Vue's
// types take such a default as a function that returns it. Each unbound child starts from the
// defaults and keeps what it wrote when its parent renders again, and a bound one writes its parent.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Trips from "./Trips.uf.tsx";

describeTargets("models/container-defaults", () => {
	it("starts the unbound children from the defaults", async () => {
		const view = await mount(Trips);
		await view.expectParity("initial");
		await expect.element(view.getByText("Trips out: days 1 to 7, direct")).toBeVisible();
		await expect.element(view.getByText("Trips back: days 1 to 7, direct")).toBeVisible();
		await expect.element(view.getByText("Bound: days 3 to 5, Porto")).toBeVisible();
	});

	it("writes one child and leaves the other", { requires: ["interactivity"] }, async () => {
		const view = await mount(Trips);
		await view.user.click(view.getByRole("button", { name: "Extend Trips out" }));
		await view.expectParity("extended");
		await expect.element(view.getByText("Trips out: days 1 to 8, Stop 1")).toBeVisible();
		await expect.element(view.getByText("Trips back: days 1 to 7, direct")).toBeVisible();
		await view.user.click(view.getByRole("button", { name: "Rename" }));
		await view.expectParity("renamed");
		await expect.element(view.getByText("Journeys out: days 1 to 8, Stop 1")).toBeVisible();
		await expect.element(view.getByText("Journeys back: days 1 to 7, direct")).toBeVisible();
	});

	it("writes the parent's array and object", { requires: ["interactivity"] }, async () => {
		const view = await mount(Trips);
		await view.user.click(view.getByRole("button", { name: "Extend Bound" }));
		await view.expectParity("bound");
		await expect
			.element(view.getByRole("status"))
			.toHaveTextContent("Bound to day 6, Porto, Stop 2");
	});
});
