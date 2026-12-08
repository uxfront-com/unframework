// fallthrough/change-listeners: a consumer's `onChange` on a component whose fallthrough element
// is a checkbox or a radio is the DOM's `change` on that element (ADR-0118, ADR-0137). It runs
// after `input`, once per toggle, after the component's own listener, before a `change` listener
// on a form around it, and never on a click whose default is prevented, where the DOM fires no
// `change`. React's `onChange` would run at the click, before `input`, and on a prevented click
// too: the React target adds it natively, through the component's `ref`. The checkboxes are a
// root element (`Toggle`) and, through a rest spread on a control component, the bound one of
// `Check`; the radios are a list of `Choice`s.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Settings from "./Settings.uf.tsx";

describeTargets("fallthrough/change-listeners", () => {
	it("renders the controls and an empty log", async () => {
		const view = await mount(Settings);
		await view.expectParity("initial");
		await expect.element(view.getByRole("checkbox", { name: "Notify" })).not.toBeChecked();
		await expect.element(view.getByRole("checkbox", { name: "Agree" })).not.toBeChecked();
	});

	it(
		"runs a consumer's change listener as the DOM's change",
		{ requires: ["interactivity", "event-semantics"] },
		async () => {
			const view = await mount(Settings);
			const entries = () =>
				view
					.getByRole("list", { name: "Log" })
					.getByRole("listitem")
					.elements()
					.map((entry) => entry.textContent);
			await view.user.click(view.getByRole("checkbox", { name: "Notify" }));
			await view.expectParity("notify-checked");
			expect(entries()).toEqual([
				"notify: input on input",
				"notify: change on input checked=true",
				"form change",
			]);
			await view.user.click(view.getByRole("checkbox", { name: "Notify" }));
			await view.expectParity("notify-unchecked");
			expect(entries().slice(3)).toEqual([
				"notify: input on input",
				"notify: change on input checked=false",
				"form change",
			]);
			await view.user.click(view.getByRole("radio", { name: "M" }));
			await view.expectParity("size-picked");
			expect(entries().slice(6)).toEqual([
				"pick M",
				"M: change on input checked=true",
				"form change",
			]);
			await view.user.click(view.getByText("Agree"));
			await view.expectParity("agreed");
			expect(entries().slice(9)).toEqual([
				"agree: input on input",
				"agree: change on input checked=true",
				"form change",
			]);
			// A prevented click leaves the box as it was, and the DOM fires no `change`.
			await view.user.click(view.getByRole("checkbox", { name: "Muted" }));
			await view.expectParity("muted-prevented");
			await expect.element(view.getByRole("checkbox", { name: "Muted" })).not.toBeChecked();
			expect(entries()).toHaveLength(12);
		},
	);
});
