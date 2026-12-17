// models/write-back-choice: a model that a component's consumer, or a choice's own listener, writes
// back to the value it had. The control shows the model, as on Vue.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Meal from "./Meal.uf.tsx";

describeTargets("models/write-back-choice", () => {
	it("shows the state in the controls", async () => {
		const view = await mount(Meal);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [false] [soup] [aisle]");
	});

	it("empties Guest from the consumer's listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Meal);
		const field = view.getByLabelText("Guest");
		await view.user.type(field, "a");
		await view.expectParity("guest-typed");
		await expect.element(field).toHaveValue("");
		await view.user.type(field, "b");
		await view.expectParity("guest-typed-again");
		await expect.element(field).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [false] [soup] [aisle]");
	});

	it("unchecks Terms from its own listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Meal);
		await view.user.click(view.getByLabelText("Terms"));
		await view.expectParity("terms-clicked");
		await expect.element(view.getByLabelText("Terms")).not.toBeChecked();
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [false] [soup] [aisle]");
	});

	it("keeps Soup from Salad's own listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Meal);
		await view.user.click(view.getByLabelText("Salad"));
		await view.expectParity("salad-clicked");
		await expect.element(view.getByLabelText("Soup")).toBeChecked();
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [false] [soup] [aisle]");
	});

	it("keeps Aisle from Seat's own listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Meal);
		await view.user.selectOptions(view.getByLabelText("Seat"), "window");
		await view.expectParity("window-selected");
		await expect.element(view.getByLabelText("Seat")).toHaveValue("aisle");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [false] [soup] [aisle]");
	});
});
