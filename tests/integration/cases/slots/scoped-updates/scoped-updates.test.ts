// slots/scoped-updates: when the child passes one row new props, the fill's elements stay.
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import Page from "./Page.uf.tsx";

describeTargets("slots/scoped-updates", () => {
	it("renders every member", async () => {
		const view = await mountScenario(Page, "initial");
		await view.expectParity("initial");
		await expect.element(view.getByRole("textbox", { name: "Reply to x" })).toBeVisible();
	});

	it("keeps a fill's field and shows its new props", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(Page, "initial");
		const input = view.getByRole("textbox", { name: "Reply to x" });
		await view.user.type(input, "hello");
		await view.user.keyboard("{ArrowLeft}{ArrowLeft}");
		const field = input.element() as HTMLInputElement;
		await view.user.keyboard("{Enter}");
		await view.expectParity("updated");
		await expect.element(input).toHaveFocus();
		expect(input.element()).toBe(field);
		expect(field.value).toBe("hello");
		expect(field.selectionStart).toBe(3);
		const row = view.container.querySelector('[data-name="member-x"]')!;
		expect(row.getAttribute("title")).toBe("Xenon");
		expect(row.getAttribute("data-kind")).toBe("a");
		expect(row.textContent).toContain("1. Xenon");
		expect(row.querySelector("em")!.textContent).toBe("BACK");
		await view.user.click(view.getByRole("button", { name: "Pick x" }));
		await view.expectParity("picked");
		await expect.element(view.getByRole("status")).toHaveTextContent("Xenon");
	});
});
