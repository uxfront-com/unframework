// models/null-text: a text field's `v-model` whose state becomes `null` (ADR-0054). The field then
// shows no text, as Vue's `vModelText` writes it. The state starts as `""`, since for an initial
// `null` Vue's server writes no `value` where other targets' servers write an empty one.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import StickyNote from "./StickyNote.uf.tsx";

describeTargets("models/null-text", () => {
	it("shows the state in the field", async () => {
		const view = await mount(StickyNote);
		await view.expectParity("initial");
		await expect.element(view.getByRole("textbox", { name: "Text" })).toHaveValue("");
		await expect.element(view.getByRole("status")).toHaveTextContent("Note:");
	});

	it(
		"empties the field when the state becomes `null`",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(StickyNote);
			await view.user.type(view.getByRole("textbox", { name: "Text" }), "a");
			await view.expectParity("typed");
			await expect.element(view.getByRole("status")).toHaveTextContent("Note: a");
			await view.user.click(view.getByRole("button", { name: "Clear" }));
			await view.expectParity("cleared");
			await expect.element(view.getByRole("textbox", { name: "Text" })).toHaveValue("");
			await expect.element(view.getByRole("status")).toHaveTextContent("No note");
		},
	);
});
