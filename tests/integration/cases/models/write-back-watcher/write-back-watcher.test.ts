// models/write-back-watcher: a model that a watcher, or a listener that waits, writes back to the
// value it had. The control shows the model, as on Vue.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Booking from "./Booking.uf.tsx";

describeTargets("models/write-back-watcher", () => {
	it("shows the state in the controls", async () => {
		const view = await mount(Booking);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [aisle] [tea]");
	});

	it("empties Note from a watcher", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const field = view.getByLabelText("Note");
		await view.user.type(field, "a");
		await view.expectParity("note-typed");
		await expect.element(field).toHaveValue("");
		await view.user.type(field, "b");
		await view.expectParity("note-typed-again");
		await expect.element(field).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [aisle] [tea]");
	});

	it(
		"empties Voucher from its own listener after an await",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Booking);
			const field = view.getByLabelText("Voucher");
			await view.user.type(field, "a");
			await view.expectParity("voucher-typed");
			await expect.element(field).toHaveValue("");
			await view.user.type(field, "b");
			await view.expectParity("voucher-typed-again");
			await expect.element(field).toHaveValue("");
			await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [aisle] [tea]");
		},
	);

	it("empties Comment from a watcher", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const field = view.getByLabelText("Comment");
		await view.user.type(field, "a");
		await view.expectParity("comment-typed");
		await expect.element(field).toHaveValue("");
		await view.user.type(field, "b");
		await view.expectParity("comment-typed-again");
		await expect.element(field).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [aisle] [tea]");
	});

	it("empties Code from a watcher on each commit", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const field = view.getByLabelText("Code");
		await view.user.type(field, "a");
		await view.user.tab();
		await view.expectParity("code-typed");
		await expect.element(field).toHaveValue("");
		await view.user.type(field, "b");
		await view.user.tab();
		await view.expectParity("code-typed-again");
		await expect.element(field).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [aisle] [tea]");
	});

	it("keeps Aisle from a watcher", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		await view.user.selectOptions(view.getByLabelText("Seat"), "window");
		await view.expectParity("window-selected");
		await expect.element(view.getByLabelText("Seat")).toHaveValue("aisle");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [aisle] [tea]");
	});

	it("keeps Tea alone from a watcher", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		await view.user.click(view.getByLabelText("Cake"));
		await view.expectParity("cake-clicked");
		await expect.element(view.getByLabelText("Tea")).toBeChecked();
		await expect.element(view.getByLabelText("Cake")).not.toBeChecked();
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [aisle] [tea]");
	});

	it("keeps the typing a watcher doesn't correct", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		await view.user.type(view.getByLabelText("Floor"), "-5");
		await view.expectParity("floor-typed");
		await expect.element(view.getByLabelText("Floor")).toHaveValue(-5);
		await view.user.type(view.getByLabelText("Tag"), "a ");
		await view.expectParity("tag-typed");
		await expect.element(view.getByLabelText("Tag")).toHaveValue("a ");
	});
});
