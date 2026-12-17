// slots/presence-empty: whether a default slot is filled is read from what the consumer wrote
// (ADR-0144), the same on every target. A fill that is empty as written leaves the slot empty; a
// fill that renders nothing at run time fills it, like an empty list, a child component that renders
// nothing or a slot of its own left empty; a forwarded slot is filled where its own is.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Fills from "./Fills.uf.tsx";

const EMPTY = ["None", "Space", "Null", "Undefined", "Fragment", "Returns null", "Relay empty"];
const LATE = [
	["Ternary", "Ternary on"],
	["And", "And on"],
	["Text", "Text on"],
	["List", "List on"],
	["Child", "Child on"],
] as const;

describeTargets("slots/presence-empty", () => {
	it("leaves a fill empty as written empty, and one empty at run time filled", async () => {
		const view = await mount(Fills);
		await view.expectParity("initial");
		for (const name of EMPTY) {
			const memo = view.getByRole("region", { name, exact: true });
			await expect.element(memo).toHaveTextContent("Empty memo");
			expect(memo.element().querySelector(".body")).toBeNull();
		}
		for (const name of [...LATE.map(([name]) => name), "Captioned empty"]) {
			const memo = view.getByRole("region", { name, exact: true });
			await expect.element(memo).not.toHaveTextContent("Empty memo");
			expect(memo.element().querySelector(".body")?.textContent).toBe("");
		}
		await expect
			.element(view.getByRole("region", { name: "Relay filled" }))
			.toHaveTextContent("Relayed body");
		const titled = view.getByRole("region", { name: "Titled filled" });
		await expect.element(titled.getByRole("heading", { name: "Relayed title" })).toBeVisible();
		expect(titled.element().querySelector("header.title")).not.toBeNull();
		await expect
			.element(view.getByRole("region", { name: "Captioned filled" }))
			.toHaveTextContent("Caption");
		const untitled = view.getByRole("region", { name: "Titled empty" });
		await expect.element(untitled).toHaveTextContent("Empty memo");
		expect(untitled.element().querySelector("header.title")).toBeNull();
	});

	it(
		"renders a fill empty at run time in the same body once it has content",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Fills);
			const bodies = LATE.map(([name]) =>
				view.getByRole("region", { name, exact: true }).element().querySelector(".body"),
			);
			await view.user.click(view.getByRole("button", { name: "Turn on" }));
			await view.expectParity("on");
			for (const [index, [name, text]] of LATE.entries()) {
				const memo = view.getByRole("region", { name, exact: true });
				await expect.element(memo).toHaveTextContent(text);
				expect(memo.element().querySelector(".body")).toBe(bodies[index]);
			}
		},
	);
});
