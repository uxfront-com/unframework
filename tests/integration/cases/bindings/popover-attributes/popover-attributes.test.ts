// bindings/popover-attributes: `popover`, `popovertarget` and `popovertargetaction` render as
// written on every target, static or bound, Vue's object binding included (ADR-0147): on
// elements, on components that pass them to their root, beside the props' rest, where the
// consumer's value wins, and on async roots. A click then opens the popover a button names.
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import PopoverMenu from "./PopoverMenu.uf.tsx";

const BOUND = { mode: "auto", target: "news", action: "show" } as const;

describeTargets("bindings/popover-attributes", () => {
	it("renders the static and the bound attributes", async () => {
		const view = await mountScenario(PopoverMenu, "open-menu");
		await view.expectParity("open-menu");
		const tips = view.getByRole("button", { name: "Tips" });
		await expect.element(tips).toHaveAttribute("popovertarget", "tips");
		await expect.element(tips).toHaveAttribute("popovertargetaction", "toggle");
		for (const name of ["Open", "Bound"]) {
			const bound = view.getByRole("button", { name });
			await expect.element(bound).toHaveAttribute("popovertarget", "news");
			await expect.element(bound).toHaveAttribute("popovertargetaction", "show");
		}
		const passed = view.getByRole("button", { name: "Passed" });
		await expect.element(passed).toHaveAttribute("popovertarget", "news");
		await expect.element(passed).toHaveAttribute("popovertargetaction", "show");
		await expect.element(view.getByText("Rest")).toHaveAttribute("popover", "auto");
		await expect.element(view.getByText("Manual")).toHaveAttribute("popover", "manual");
		// The late field, a button-like input, has the same text after it.
		const late = view.getByText("Late").first();
		await expect.element(late).toHaveAttribute("popover", "auto");
		await expect.element(late).toHaveAttribute("id", "late");
		await expect.element(late).toHaveAttribute("title", "From the consumer");
	});

	it("renders no attribute for an undefined value", async () => {
		const view = await mountScenario(PopoverMenu, "unset");
		await view.expectParity("unset");
		const bound = view.getByRole("button", { name: "Bound" });
		await expect.element(bound).not.toHaveAttribute("popovertarget");
		await expect.element(bound).not.toHaveAttribute("popovertargetaction");
		await expect.element(view.getByText("News")).not.toHaveAttribute("popover");
	});

	it("follows the bound values", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(PopoverMenu, "open-menu");
		const bound = view.getByRole("button", { name: "Bound" });
		await view.rerender({});
		await view.expectParity("cleared");
		await expect.element(bound).not.toHaveAttribute("popovertarget");
		await view.rerender(BOUND);
		await view.expectParity("rebound");
		await expect.element(bound).toHaveAttribute("popovertarget", "news");
	});

	it("opens the popover a button names", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(PopoverMenu, "open-menu");
		const tips = view.getByText("Press Escape to close.");
		await expect.element(tips).not.toBeVisible();
		await view.user.click(view.getByRole("button", { name: "Tips" }));
		await view.expectParity("opened");
		await expect.element(tips).toBeVisible();
		expect(tips.element().matches(":popover-open")).toBe(true);
	});
});
