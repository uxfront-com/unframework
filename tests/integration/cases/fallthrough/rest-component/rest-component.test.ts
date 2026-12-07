// fallthrough/rest-component: a component turns fallthrough off and spreads its props' rest on a
// child component (ADR-0136), whose root <input> takes what the consumer passes: an `id`, an
// `aria-describedby`, a `data-*` attribute, an `onFocus` and a ref. The component's root <label>
// keeps the consumer's `class` and `style`. `PrimaryToggle` reaches `Toggle` as its root
// component, and `Field` spreads the rest on an element in a fill its root renders once.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Settings from "./Settings.uf.tsx";

const SWITCHES = [
	{ name: "Minimal", id: "minimal", own: "minimal" },
	{ name: "Toggle", id: "toggle", own: "toggle" },
	{ name: "Primary", id: "primary", own: "primary" },
] as const;

describeTargets("fallthrough/rest-component", () => {
	it("puts the attributes on the input, and the class and style on the root", async () => {
		const view = await mount(Settings);
		await view.expectParity("initial");
		for (const { name, id, own } of SWITCHES) {
			const input = view.getByRole("switch", { name });
			await expect.element(input).toHaveAttribute("id", id);
			await expect.element(input).toHaveAttribute("data-test", id);
			await expect.element(input).toHaveAccessibleDescription("Applies at once.");
			await expect.element(input).not.toHaveClass("wide");
			const label = input.element().closest("label")!;
			expect(label.classList.contains("wide")).toBe(true);
			expect(label.classList.contains(own)).toBe(true);
			expect(label.style.marginTop).toBe("4px");
			expect(label.hasAttribute("id")).toBe(false);
			expect(label.hasAttribute("data-test")).toBe(false);
		}
		await expect.element(view.getByRole("switch", { name: "Toggle" })).toHaveClass("toggle-field");
		const field = view.getByRole("textbox", { name: "Name" });
		await expect.element(field).toHaveAttribute("id", "name");
		await expect.element(field).toHaveAttribute("data-test", "name");
		await expect.element(field).toHaveAccessibleDescription("Applies at once.");
		await expect.element(field).toHaveClass("wide");
		await expect.element(field).toHaveStyle({ marginTop: "4px" });
	});

	it("fires the listener from the input", { requires: ["interactivity"] }, async () => {
		const view = await mount(Settings);
		await view.user.click(view.getByRole("switch", { name: "Toggle" }));
		await view.expectParity("focused");
		await expect.element(view.getByText("Focuses: 1")).toBeVisible();
		await expect.element(view.getByRole("switch", { name: "Toggle" })).toBeChecked();
		await view.user.click(view.getByRole("textbox", { name: "Name" }));
		await view.expectParity("field-focused");
		await expect.element(view.getByText("Focuses: 2")).toBeVisible();
	});

	it(
		"holds the input in a ref on the component",
		{ requires: ["interactivity", "expose"] },
		async () => {
			const view = await mount(Settings);
			await view.user.click(view.getByRole("button", { name: "Focus minimal" }));
			await view.expectParity("minimal-ref");
			await expect.element(view.getByRole("switch", { name: "Minimal" })).toHaveFocus();
			await view.user.click(view.getByRole("button", { name: "Focus toggle" }));
			await view.expectParity("toggle-ref");
			await expect.element(view.getByRole("switch", { name: "Toggle" })).toHaveFocus();
			await view.user.click(view.getByRole("button", { name: "Focus primary" }));
			await view.expectParity("primary-ref");
			await expect.element(view.getByRole("switch", { name: "Primary" })).toHaveFocus();
			await expect.element(view.getByText("Focuses: 3")).toBeVisible();
		},
	);
});
