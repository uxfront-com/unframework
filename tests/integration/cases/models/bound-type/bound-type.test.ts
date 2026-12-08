// models/bound-type: `v-model` on an <input> whose bound `type` is a union of text types binds
// its value as text (ADR-0054), as a reveal-password field does. Switching the type keeps the
// one element, its value and the focus on every target.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Login from "./Login.uf.tsx";

describeTargets("models/bound-type", () => {
	it("renders one password input", async () => {
		const view = await mount(Login);
		await view.expectParity("initial");
		const field = view.getByLabelText("Password");
		await expect.element(field).toHaveAttribute("type", "password");
		await expect.element(field).toHaveValue("");
		expect(
			view.getByRole("form", { name: "Sign in" }).element().querySelectorAll("input"),
		).toHaveLength(1);
	});

	it(
		"keeps the value and the focus as the type switches",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Login);
			const form = view.getByRole("form", { name: "Sign in" }).element();
			const field = view.getByLabelText("Password");
			await view.user.type(field, "hunter2");
			await view.expectParity("typed");
			const input = field.element() as HTMLInputElement;
			expect(document.activeElement).toBe(input);

			await view.user.click(view.getByRole("button", { name: "Show password" }));
			await view.expectParity("revealed");
			await expect.element(field).toHaveAttribute("type", "text");
			expect(field.element()).toBe(input);
			expect(document.activeElement).toBe(input);
			expect(input.value).toBe("hunter2");
			expect(form.querySelectorAll("input")).toHaveLength(1);
			await expect.element(view.getByRole("status")).toHaveTextContent("hunter2");

			await view.user.click(view.getByRole("button", { name: "Hide password" }));
			await view.user.keyboard("!");
			await view.expectParity("hidden");
			await expect.element(field).toHaveAttribute("type", "password");
			expect(field.element()).toBe(input);
			expect(input.value).toBe("hunter2!");
			expect(form.querySelectorAll("input")).toHaveLength(1);
			await expect.element(view.getByRole("status")).toHaveTextContent("hunter2!");
		},
	);
});
