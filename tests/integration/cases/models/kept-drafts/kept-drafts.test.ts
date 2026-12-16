// models/kept-drafts: a field whose text isn't its model's yet keeps it while another of its
// attributes changes: a lazy field before its `change`, a trimmed one at a space, a number one at a
// decimal point, and a lazy component root, whose attribute and listener are its consumer's.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Booking from "./Booking.uf.tsx";

describeTargets("models/kept-drafts", () => {
	it("shows the models in the fields", async () => {
		const view = await mount(Booking);
		await view.expectParity("initial");
		await expect.element(view.getByRole("textbox", { name: "Nights" })).toHaveValue("0");
		await expect.element(view.getByRole("textbox", { name: "Team" })).toHaveValue("Core");
	});

	it("keeps a lazy field's text until it commits", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const city = view.getByRole("textbox", { name: "City" });
		await view.user.click(city);
		await view.user.keyboard("a");
		await view.user.keyboard("b");
		await view.expectParity("lazy");
		await expect.element(city).toHaveValue("ab");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [0] [] 2");
	});

	it("keeps a lazy textarea's text until it commits", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const notes = view.getByRole("textbox", { name: "Notes" });
		await view.user.click(notes);
		await view.user.keyboard("a");
		await view.user.keyboard("b");
		await view.expectParity("lazy-textarea");
		await expect.element(notes).toHaveValue("ab");
	});

	it("keeps the space between two words", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const guest = view.getByRole("textbox", { name: "Guest" });
		await view.user.click(guest);
		await view.user.keyboard("a");
		await view.user.keyboard(" ");
		await view.user.keyboard("b");
		await view.expectParity("trimmed");
		await expect.element(guest).toHaveValue("a b");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [a b] [0] [] 3");
	});

	it("keeps a number's decimal point", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const nights = view.getByRole("textbox", { name: "Nights" });
		await view.user.click(nights);
		await view.user.keyboard("{End}");
		await view.user.keyboard("{Backspace}");
		await view.user.keyboard("1");
		await view.user.keyboard(".");
		await view.expectParity("number");
		await expect.element(nights).toHaveValue("1.");
	});

	it("keeps the text of a component's lazy root", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		const alias = view.getByRole("textbox", { name: "Alias" });
		await view.user.click(alias);
		await view.user.keyboard("a");
		await view.user.keyboard("b");
		await view.expectParity("root");
		await expect.element(alias).toHaveValue("ab");
	});

	it("shows a model changed from outside", { requires: ["interactivity"] }, async () => {
		const view = await mount(Booking);
		await view.user.click(view.getByRole("button", { name: "Suggest" }));
		await view.expectParity("suggested");
		await expect.element(view.getByRole("textbox", { name: "City" })).toHaveValue("Porto");
		await expect.element(view.getByRole("textbox", { name: "Alias" })).toHaveValue("Ada");
	});
});
