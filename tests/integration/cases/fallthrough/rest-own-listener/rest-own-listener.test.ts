// fallthrough/rest-own-listener: a component with `inheritAttrs: false` puts a `change` listener
// and a `title` of its own on the element its props' rest is spread on, then the rest (ADR-0118,
// ADR-0136, ADR-0139). The consumer's `title` wins, and the component's own listener runs before
// the consumer's. `Check` spreads the rest on a control component, beside its `v-model`, and `Box`
// on its root checkbox. Vue prints the rest after the listener on purpose: its place sets the
// order of Vue's `mergeProps`.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Form from "./Form.uf.tsx";

describeTargets("fallthrough/rest-own-listener", () => {
	it("renders the consumer's title over the component's own", async () => {
		const view = await mount(Form);
		await view.expectParity("initial");
		await expect
			.element(view.getByRole("checkbox", { name: "Agree" }))
			.toHaveAttribute("title", "Agree to the terms");
		await expect
			.element(view.getByRole("checkbox", { name: "Subscribe" }))
			.toHaveAttribute("title", "Subscribe to the newsletter");
	});

	it(
		"runs the component's own change listener before the consumer's",
		{ requires: ["interactivity", "event-semantics"] },
		async () => {
			const view = await mount(Form);
			const entries = () =>
				view
					.getByRole("list", { name: "Log" })
					.getByRole("listitem")
					.elements()
					.map((entry) => entry.textContent);
			await view.user.click(view.getByText("Agree"));
			await view.expectParity("agreed");
			expect(entries()).toEqual(["agree: toggled", "agree: change on input checked=true"]);
			await view.user.click(view.getByRole("checkbox", { name: "Subscribe" }));
			await view.expectParity("subscribed");
			expect(entries().slice(2)).toEqual([
				"subscribe: toggled",
				"subscribe: change on input checked=true",
			]);
		},
	);
});
