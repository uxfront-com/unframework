// fallthrough/listener-order: an element's listeners of one event run in order, and all of them
// before a listener of the event on an ancestor, as the DOM runs them: a `v-model`'s before the
// element's own (A), several of the element's own (B), and a consumer's after the component's own
// on its root (C), whose `preventDefault()` keeps the box as it was. On Qwik each element's
// listeners are one `$` handler, since the loader runs an ancestor's before the next `$` handler
// of the element (ADR-0143).
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Order from "./Order.uf.tsx";

describeTargets("fallthrough/listener-order", () => {
	it("renders the boxes and an empty log", async () => {
		const view = await mount(Order);
		await view.expectParity("initial");
		await expect.element(view.getByRole("checkbox", { name: "A" })).not.toBeChecked();
	});

	it(
		"runs an element's listeners before its ancestor's",
		{ requires: ["interactivity", "event-semantics"] },
		async () => {
			const view = await mount(Order);
			const entries = () =>
				view
					.getByRole("list", { name: "Log" })
					.getByRole("listitem")
					.elements()
					.map((entry) => entry.textContent);
			await view.user.click(view.getByRole("checkbox", { name: "A" }));
			await view.expectParity("a-checked");
			expect(entries()).toEqual(["a own true", "form change"]);
			await view.user.click(view.getByRole("checkbox", { name: "B" }));
			await view.expectParity("b-checked");
			expect(entries().slice(2)).toEqual(["b one", "b once", "form change"]);
			// The consumer's `preventDefault()` runs after the box's own listener: the box stays
			// unchecked, and the DOM fires no `change`.
			await view.user.click(view.getByRole("checkbox", { name: "C" }));
			await view.expectParity("c-prevented");
			await expect.element(view.getByRole("checkbox", { name: "C" })).not.toBeChecked();
			expect(entries().slice(5)).toEqual(["c own"]);
		},
	);
});
