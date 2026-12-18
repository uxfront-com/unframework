// models/listener-around: an element around a bound field listens to the event its `v-model` writes on.
// The listener reads the new value, and the field shows what it writes back.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import type { View } from "@unframework.dev/testing";
import { expect } from "vitest";

import OrderForm from "./OrderForm.uf.tsx";

const EMPTY = "[] [] [] [] [] [a] [no]";

async function heard(view: View, line: string) {
	await expect.element(view.getByRole("list", { name: "Log" })).toHaveTextContent(line);
	await expect.element(view.getByRole("status")).toHaveTextContent(EMPTY);
}

describeTargets("models/listener-around", () => {
	it("shows the models", async () => {
		const view = await mount(OrderForm);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent(EMPTY);
	});

	it("reads and empties Plain", { requires: ["interactivity"] }, async () => {
		const view = await mount(OrderForm);
		await view.user.click(view.getByLabelText("Plain"));
		await view.user.keyboard("5");
		await view.expectParity("plain");
		await heard(view, "plain 5");
		await expect.element(view.getByLabelText("Plain")).toHaveValue("");
	});

	it("reads and empties Trimmed", { requires: ["interactivity"] }, async () => {
		const view = await mount(OrderForm);
		await view.user.click(view.getByLabelText("Trimmed"));
		await view.user.keyboard("5");
		await view.expectParity("trimmed");
		await heard(view, "trimmed 5");
		await expect.element(view.getByLabelText("Trimmed")).toHaveValue("");
	});

	it("reads and empties Number", { requires: ["interactivity"] }, async () => {
		const view = await mount(OrderForm);
		await view.user.click(view.getByLabelText("Number"));
		await view.user.keyboard("5");
		await view.expectParity("number");
		await heard(view, "number 5");
		await expect.element(view.getByLabelText("Number")).toHaveValue("");
	});

	it("reads and empties Notes", { requires: ["interactivity"] }, async () => {
		const view = await mount(OrderForm);
		await view.user.click(view.getByLabelText("Notes"));
		await view.user.keyboard("5");
		await view.expectParity("notes");
		await heard(view, "notes 5");
		await expect.element(view.getByLabelText("Notes")).toHaveValue("");
	});

	it("reads and empties Lazy", { requires: ["interactivity"] }, async () => {
		const view = await mount(OrderForm);
		await view.user.click(view.getByLabelText("Lazy"));
		await view.user.keyboard("5{Tab}");
		await view.expectParity("lazy");
		await heard(view, "lazy 5");
		await expect.element(view.getByLabelText("Lazy")).toHaveValue("");
	});

	it("reads and resets Size", { requires: ["interactivity"] }, async () => {
		const view = await mount(OrderForm);
		await view.user.selectOptions(view.getByLabelText("Size"), "b");
		await view.expectParity("size");
		await heard(view, "size b");
		await expect.element(view.getByLabelText("Size")).toHaveValue("a");
	});

	it("reads and unchecks Agreed", { requires: ["interactivity"] }, async () => {
		const view = await mount(OrderForm);
		await view.user.click(view.getByLabelText("Agreed"));
		await view.expectParity("agreed");
		await heard(view, "agreed true");
		await expect.element(view.getByLabelText("Agreed")).not.toBeChecked();
	});
});
