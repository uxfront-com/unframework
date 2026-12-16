// models/lazy-and-root: the listeners of a lazy field, and of a bound text field that is its
// component's root (ADR-0149). The model is written first, as Vue writes it, so each listener
// reads the new value, the component's own before its consumer's, and each runs once.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import type { View } from "@unframework.dev/testing";
import { expect } from "vitest";

import Trip from "./Trip.uf.tsx";

/** The lines the listeners logged, in order. */
const logged = (view: View) =>
	view
		.getByRole("list", { name: "Log" })
		.getByRole("listitem")
		.elements()
		.map((line) => line.textContent);

describeTargets("models/lazy-and-root", () => {
	it("shows the state in the fields", async () => {
		const view = await mount(Trip);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent(", , , 1, ,");
		expect(logged(view)).toEqual([]);
	});

	it(
		"writes a lazy model before its own change listener",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Trip);
			await view.user.fill(view.getByRole("textbox", { name: "City" }), "a");
			await view.user.tab();
			await view.expectParity("city");
			await expect.element(view.getByRole("status")).toHaveTextContent("a, , , 1, ,");
			expect(logged(view)).toEqual(["city a"]);
		},
	);

	it(
		"keeps what the own listener writes to the model",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Trip);
			const code = view.getByRole("textbox", { name: "Code" });
			await view.user.fill(code, "ab");
			await view.user.tab();
			await view.expectParity("code");
			await expect.element(view.getByRole("status")).toHaveTextContent(", AB, , 1, ,");
			await expect.element(code).toHaveValue("AB");
		},
	);

	it(
		"writes a lazy textarea's model before a once listener and another",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Trip);
			await view.user.fill(view.getByRole("textbox", { name: "About" }), "a");
			await view.user.tab();
			await view.expectParity("about");
			await expect.element(view.getByRole("status")).toHaveTextContent(", , a, 1, ,");
			expect(logged(view)).toEqual(["first about a", "about a"]);
		},
	);

	it("writes a lazy number as a number", { requires: ["interactivity"] }, async () => {
		const view = await mount(Trip);
		await view.user.fill(view.getByRole("spinbutton", { name: "Seats" }), "4");
		await view.user.tab();
		await view.expectParity("seats");
		await expect.element(view.getByRole("status")).toHaveTextContent(", , , 4, ,");
		expect(logged(view)).toEqual(["seats 5"]);
	});

	it(
		"writes a component's lazy model, and its parent's state, first",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Trip);
			await view.user.fill(view.getByRole("textbox", { name: "Town" }), "a");
			await view.user.tab();
			await view.expectParity("town");
			await expect.element(view.getByRole("status")).toHaveTextContent(", , , 1, a,");
			expect(logged(view)).toEqual(["town a"]);
		},
	);

	it(
		"runs a bound root's own input listener, then its consumer's",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Trip);
			const nickname = view.getByRole("textbox", { name: "Nickname" });
			await view.user.fill(nickname, "a");
			await view.expectParity("nickname");
			await expect.element(nickname).toHaveValue("a");
			expect(logged(view)).toEqual(["own a", "consumer"]);
		},
	);

	it(
		"writes a bound root's model, and its parent's state, before a consumer's listener",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Trip);
			await view.user.fill(view.getByRole("textbox", { name: "Handle" }), "b");
			await view.expectParity("handle");
			await expect.element(view.getByRole("status")).toHaveTextContent(", , , 1, , b");
			expect(logged(view)).toEqual(["handle b"]);
		},
	);
});
