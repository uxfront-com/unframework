// models/own-listeners: a control with a `v-model` and listeners of its own of the event the
// `v-model` listens to (ADR-0146). The model is written first, as Vue writes it, so each listener
// reads the new value: wherever it is written, in attribute order, and before a consumer's.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import type { View } from "@unframework.dev/testing";
import { expect } from "vitest";

import Membership from "./Membership.uf.tsx";

/** The lines the listeners logged, in order. */
const logged = (view: View) =>
	view
		.getByRole("list", { name: "Log" })
		.getByRole("listitem")
		.elements()
		.map((line) => line.textContent);

describeTargets("models/own-listeners", () => {
	it("shows the state in the controls", async () => {
		const view = await mount(Membership);
		await view.expectParity("initial");
		await expect
			.element(view.getByRole("status"))
			.toHaveTextContent("false, monthly, s, , , 1, , false");
		expect(logged(view)).toEqual([]);
	});

	it("writes a checkbox's model first", { requires: ["interactivity"] }, async () => {
		const view = await mount(Membership);
		await view.user.click(view.getByRole("checkbox", { name: "Agree" }));
		await view.expectParity("agreed");
		expect(logged(view)).toEqual(["agree true"]);
		await expect
			.element(view.getByRole("status"))
			.toHaveTextContent("true, monthly, s, , , 1, , false");
	});

	it(
		"writes a radio's model before a listener written above it",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Membership);
			await view.user.click(view.getByRole("radio", { name: "Yearly" }));
			await view.expectParity("yearly");
			expect(logged(view)).toEqual(["plan yearly"]);
			await expect
				.element(view.getByRole("status"))
				.toHaveTextContent("false, yearly, s, , , 1, , false");
		},
	);

	it("writes a select's model first", { requires: ["interactivity"] }, async () => {
		const view = await mount(Membership);
		await view.user.selectOptions(view.getByRole("combobox", { name: "Size" }), "l");
		await view.expectParity("large");
		expect(logged(view)).toEqual(["size l"]);
		await expect
			.element(view.getByRole("status"))
			.toHaveTextContent("false, monthly, l, , , 1, , false");
	});

	it(
		"writes a text field's model before a function and a listener that returns early",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Membership);
			await view.user.fill(view.getByRole("textbox", { name: "Name" }), "a");
			await view.expectParity("named");
			expect(logged(view)).toEqual(["name a a"]);
			await view.user.fill(view.getByRole("textbox", { name: "Notes" }), "a");
			await view.expectParity("noted");
			expect(logged(view)).toEqual(["name a a", "notes a"]);
			await expect
				.element(view.getByRole("status"))
				.toHaveTextContent("false, monthly, s, a, a, 1, , false");
		},
	);

	it("writes a number and a trimmed model first", { requires: ["interactivity"] }, async () => {
		const view = await mount(Membership);
		await view.user.fill(view.getByRole("textbox", { name: "Seats" }), "4");
		await view.expectParity("seated");
		expect(logged(view)).toEqual(["seats number 4"]);
		await view.user.fill(view.getByRole("textbox", { name: "Code" }), "a ");
		await view.expectParity("coded");
		expect(logged(view)).toEqual(["seats number 4", "code [a]"]);
		await expect
			.element(view.getByRole("status"))
			.toHaveTextContent("false, monthly, s, , , 4, a, false");
	});

	it("writes the model before an async listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(Membership);
		await view.user.click(view.getByRole("checkbox", { name: "Alerts" }));
		await view.expectParity("alerted");
		expect(logged(view)).toEqual(["alerts true"]);
		await expect
			.element(view.getByRole("status"))
			.toHaveTextContent("false, monthly, s, , , 1, , true");
	});

	it(
		"runs a root's own listener after the write, then the consumer's",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Membership);
			await view.user.click(view.getByRole("checkbox", { name: "Pledge" }));
			await view.expectParity("pledged");
			expect(logged(view)).toEqual(["own true", "consumer"]);
			await expect.element(view.getByRole("checkbox", { name: "Pledge" })).toBeChecked();
			await view.user.click(view.getByRole("checkbox", { name: "Remind me" }));
			await view.expectParity("reminded");
			expect(logged(view).slice(2)).toEqual(["remind true", "reminded"]);
		},
	);

	it(
		"runs two listeners in their order, each after the write",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Membership);
			await view.user.click(view.getByRole("checkbox", { name: "Muted" }));
			await view.expectParity("muted");
			expect(logged(view)).toEqual(["muted true", "first muted true"]);
			await view.user.fill(view.getByRole("textbox", { name: "Query" }), "a");
			await view.expectParity("queried");
			expect(logged(view).slice(2)).toEqual(["first query a", "query a"]);
			await view.user.fill(view.getByRole("textbox", { name: "Alias" }), "a");
			await view.expectParity("aliased");
			expect(logged(view).slice(4)).toEqual(["first alias a"]);
			await expect.element(view.getByText("true, a, a", { exact: true })).toBeVisible();
		},
	);
});
