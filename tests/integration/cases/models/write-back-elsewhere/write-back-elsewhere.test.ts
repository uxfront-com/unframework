// models/write-back-elsewhere: a model that code away from its field writes back to the value it
// had. The field shows the model, as on Vue.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Signup from "./Signup.uf.tsx";

describeTargets("models/write-back-elsewhere", () => {
	it("shows the state in the fields", async () => {
		const view = await mount(Signup);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [news]");
	});

	it("empties Promo from a composable's callback", { requires: ["interactivity"] }, async () => {
		const view = await mount(Signup);
		const field = view.getByLabelText("Promo");
		await view.user.type(field, "a");
		await view.expectParity("promo-typed");
		await expect.element(field).toHaveValue("");
		await view.user.type(field, "b");
		await view.expectParity("promo-typed-again");
		await expect.element(field).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [news]");
	});

	it("empties Alias from a listener on the document", { requires: ["interactivity"] }, async () => {
		const view = await mount(Signup);
		const field = view.getByLabelText("Alias");
		await view.user.type(field, "a");
		await view.expectParity("alias-typed");
		await expect.element(field).toHaveValue("");
		await view.user.type(field, "b");
		await view.expectParity("alias-typed-again");
		await expect.element(field).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [news]");
	});

	it("empties Street from the next field's focus", { requires: ["interactivity"] }, async () => {
		const view = await mount(Signup);
		const field = view.getByLabelText("Street");
		await view.user.type(field, "a");
		await view.user.tab();
		await view.expectParity("street-typed");
		await expect.element(field).toHaveValue("");
		await view.user.type(field, "b");
		await view.user.tab();
		await view.expectParity("street-typed-again");
		await expect.element(field).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [news]");
	});

	it("keeps News from the list's own click", { requires: ["interactivity"] }, async () => {
		const view = await mount(Signup);
		await view.user.click(view.getByRole("option", { name: "Offers" }));
		await view.expectParity("offers-clicked");
		await expect.element(view.getByLabelText("Topics")).toHaveValue(["news"]);
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [news]");
	});
});
