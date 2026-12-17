// models/write-back-ancestor: a model that a listener on an ancestor writes back to the value it
// had. The control shows the model, as on Vue.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Order from "./Order.uf.tsx";

/** What a field shows now. */
const shownBy = (field: { element(): Element }) => (field.element() as HTMLInputElement).value;

// React keeps what is typed in Note and Remark, and its model too (UXF-1602). Their tests compare
// both steps with Vue before they assert, so React's run reaches every scenario.
describeTargets("models/write-back-ancestor", () => {
	it("shows the state in the controls", async () => {
		const view = await mount(Order);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [false] [small] []");
	});

	it("empties Note from the ancestor's listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Order);
		const field = view.getByLabelText("Note");
		await view.user.type(field, "a");
		await view.expectParity("note-typed");
		const first = shownBy(field);
		await view.user.type(field, "b");
		await view.expectParity("note-typed-again");
		expect([first, shownBy(field)]).toEqual(["", ""]);
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [false] [small] []");
	});

	it("empties Remark from its wrapper's event", { requires: ["interactivity"] }, async () => {
		const view = await mount(Order);
		const field = view.getByLabelText("Remark");
		await view.user.type(field, "a");
		await view.expectParity("remark-typed");
		const first = shownBy(field);
		await view.user.type(field, "b");
		await view.expectParity("remark-typed-again");
		expect([first, shownBy(field)]).toEqual(["", ""]);
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [false] [small] []");
	});

	it("unchecks Gift from the ancestor's listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Order);
		await view.user.click(view.getByLabelText("Gift"));
		await view.expectParity("gift-clicked");
		await expect.element(view.getByLabelText("Gift")).not.toBeChecked();
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [false] [small] []");
	});

	it("keeps Small from the ancestor's listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Order);
		await view.user.selectOptions(view.getByLabelText("Size"), "large");
		await view.expectParity("large-selected");
		await expect.element(view.getByLabelText("Size")).toHaveValue("small");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [false] [small] []");
	});

	it(
		"empties Phone from the listener around its component",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Order);
			const field = view.getByLabelText("Phone");
			await view.user.type(field, "a");
			await view.expectParity("phone-typed");
			await expect.element(field).toHaveValue("");
			await view.user.type(field, "b");
			await view.expectParity("phone-typed-again");
			await expect.element(field).toHaveValue("");
			await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [false] [small] []");
		},
	);

	it("keeps the typing the ancestor doesn't correct", { requires: ["interactivity"] }, async () => {
		const view = await mount(Order);
		await view.user.type(view.getByLabelText("Floor"), "-5");
		await view.expectParity("floor-typed");
		await expect.element(view.getByLabelText("Floor")).toHaveValue(-5);
		await view.user.type(view.getByLabelText("Tag"), "a ");
		await view.expectParity("tag-typed");
		await expect.element(view.getByLabelText("Tag")).toHaveValue("a ");
	});
});
