// fallthrough/root-component-own-values: Accent's root is Base, and Accent sets Base's `tone` and
// listens to Base's `click` itself (ADR-0130). A panel passes Accent a `tone` and a `click`
// listener too: the panel's `tone` wins, its `undefined` included, which gives Base's default,
// and a click runs Accent's listener, then the panel's. Without one, Accent's own value stays.
// Wrap's root is Accent: the same holds through it, Six passing nothing and Seven passing all.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Panel from "./Panel.uf.tsx";

describeTargets("fallthrough/root-component-own-values", () => {
	it("gives the consumer's value, undefined included, over the own one", async () => {
		const view = await mount(Panel);
		await view.expectParity("initial");
		await expect
			.element(view.getByRole("button", { name: "Four: idle" }))
			.toHaveAttribute("data-tone", "plain");
		await expect
			.element(view.getByRole("button", { name: "Five: idle" }))
			.toHaveAttribute("data-tone", "loud");
		await expect
			.element(view.getByRole("button", { name: "Six: idle" }))
			.toHaveAttribute("data-tone", "loud");
		await expect
			.element(view.getByRole("button", { name: "Seven: idle" }))
			.toHaveAttribute("data-tone", "plain");
	});

	it("updates the consumer's value", { requires: ["interactivity"] }, async () => {
		const view = await mount(Panel);
		await view.user.click(view.getByRole("button", { name: "Soften" }));
		await view.expectParity("after-override");
		await expect
			.element(view.getByRole("button", { name: "Four: idle" }))
			.toHaveAttribute("data-tone", "soft");
		await expect
			.element(view.getByRole("button", { name: "Six: idle" }))
			.toHaveAttribute("data-tone", "loud");
		await expect
			.element(view.getByRole("button", { name: "Seven: idle" }))
			.toHaveAttribute("data-tone", "soft");
	});

	it("runs the own listener, then the consumer's", { requires: ["interactivity"] }, async () => {
		const view = await mount(Panel);
		await view.user.click(view.getByRole("button", { name: "Four: idle" }));
		await view.expectParity("after-click");
		await expect.element(view.getByText("Log: pressed 42")).toBeVisible();
	});

	it(
		"runs the own listener, then the consumer's, through a chain",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Panel);
			await view.user.click(view.getByRole("button", { name: "Seven: idle" }));
			await view.expectParity("after-click-seven");
			await expect.element(view.getByText("Log: pressed 42")).toBeVisible();
		},
	);
});
