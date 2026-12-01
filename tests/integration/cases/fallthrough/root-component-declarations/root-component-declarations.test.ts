// fallthrough/root-component-declarations: Base declares a prop, a model and an event, and
// Primary's root is Base, Launch's root Primary (ADR-0130). A toolbar passes Primary and Launch
// Base's `tone`, binds Base's model `value` and listens to Base's `click`: each reaches Base's own
// declaration, with Base's types, and a bare Primary keeps Base's defaults.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Toolbar from "./Toolbar.uf.tsx";

describeTargets("fallthrough/root-component-declarations", () => {
	it("passes the prop and the model on to the root component", async () => {
		const view = await mount(Toolbar);
		await view.expectParity("initial");
		await expect
			.element(view.getByRole("button", { name: "One: ready" }))
			.toHaveAttribute("data-tone", "loud");
		await expect
			.element(view.getByRole("button", { name: "Two: ready" }))
			.toHaveAttribute("data-tone", "loud");
		await expect
			.element(view.getByRole("button", { name: "Three: idle" }))
			.toHaveAttribute("data-tone", "plain");
	});

	it("passes the event and the model's writes back", { requires: ["interactivity"] }, async () => {
		const view = await mount(Toolbar);
		await view.user.click(view.getByRole("button", { name: "One: ready" }));
		await view.expectParity("after-click-one");
		await expect.element(view.getByText("Got 42, one pressed, two ready")).toBeVisible();
		await view.user.click(view.getByRole("button", { name: "Two: ready" }));
		await view.expectParity("after-click-two");
		await expect.element(view.getByText("Got 43, one pressed, two pressed")).toBeVisible();
		await view.user.click(view.getByRole("button", { name: "Reset" }));
		await view.expectParity("after-reset");
		await expect.element(view.getByRole("button", { name: "One: reset" })).toBeVisible();
		await expect.element(view.getByRole("button", { name: "Two: reset" })).toBeVisible();
	});
});
