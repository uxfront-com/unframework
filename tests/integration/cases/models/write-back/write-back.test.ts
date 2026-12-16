// models/write-back: a field whose own listener writes its model back to a value it had. The field
// shows the model after the listener, as on Vue, and keeps the text the person is still typing.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import type { View } from "@unframework.dev/testing";
import { expect } from "vitest";

import TagEditor from "./TagEditor.uf.tsx";

const FIELDS = ["Alias", "Seats", "Label", "Code", "Limit", "Owner"];

/** The field and its model, which the status lists in the fields' order, both hold `value`. */
async function shows(view: View, name: string, value: string) {
	const models = () =>
		view
			.getByRole("status")
			.element()
			.textContent?.match(/\[[^\]]*\]/g) ?? [];
	await expect.poll(() => models()[FIELDS.indexOf(name)]).toBe(`[${value}]`);
	const field = view.getByLabelText(name).element() as HTMLInputElement;
	await expect.poll(() => field.value).toBe(value);
}

describeTargets("models/write-back", () => {
	it("shows the state in the fields", async () => {
		const view = await mount(TagEditor);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("[] [] [] [] [1] []");
	});

	it("empties a trimmed field on each edit", { requires: ["interactivity"] }, async () => {
		const view = await mount(TagEditor);
		await view.user.click(view.getByLabelText("Alias"));
		await view.user.keyboard("a");
		await view.expectParity("alias-first");
		await shows(view, "Alias", "");
		await view.user.keyboard("b");
		await view.expectParity("alias-second");
		await shows(view, "Alias", "");
	});

	it("clamps a number field on each edit", { requires: ["interactivity"] }, async () => {
		const view = await mount(TagEditor);
		await view.user.click(view.getByLabelText("Seats"));
		await view.user.keyboard("50");
		await view.expectParity("seats-clamped");
		await shows(view, "Seats", "10");
		await view.user.keyboard("{End}0");
		await view.expectParity("seats-clamped-again");
		await shows(view, "Seats", "10");
	});

	it("keeps a minus sign in an empty number field", { requires: ["interactivity"] }, async () => {
		const view = await mount(TagEditor);
		await view.user.click(view.getByLabelText("Seats"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("seats-negative");
		await shows(view, "Seats", "-5");
	});

	it("corrects a lazy field on each Tab", { requires: ["interactivity"] }, async () => {
		const view = await mount(TagEditor);
		await view.user.click(view.getByLabelText("Label"));
		await view.user.keyboard("a{Tab}");
		await view.user.keyboard("ab{Tab}");
		await view.user.keyboard("50{Tab}");
		await view.expectParity("tab-first");
		await shows(view, "Label", "");
		await shows(view, "Code", "AB");
		await shows(view, "Limit", "10");
		await view.user.tripleClick(view.getByLabelText("Label"));
		await view.user.keyboard("a{Tab}");
		await view.user.tripleClick(view.getByLabelText("Code"));
		await view.user.keyboard("ab{Tab}");
		await view.user.tripleClick(view.getByLabelText("Limit"));
		await view.user.keyboard("50{Tab}");
		await view.expectParity("tab-second");
		await shows(view, "Label", "");
		await shows(view, "Code", "AB");
		await shows(view, "Limit", "10");
	});

	it("corrects a lazy field on each Enter", { requires: ["interactivity"] }, async () => {
		const view = await mount(TagEditor);
		await view.user.tripleClick(view.getByLabelText("Label"));
		await view.user.keyboard("a{Enter}");
		await view.user.keyboard("a{Enter}");
		await view.expectParity("enter-label");
		await shows(view, "Label", "");
		await view.user.tripleClick(view.getByLabelText("Code"));
		await view.user.keyboard("ab{Enter}");
		await view.user.tripleClick(view.getByLabelText("Code"));
		await view.user.keyboard("ab{Enter}");
		await view.expectParity("enter-code");
		await shows(view, "Code", "AB");
		await view.user.tripleClick(view.getByLabelText("Limit"));
		await view.user.keyboard("50{Enter}");
		await view.user.tripleClick(view.getByLabelText("Limit"));
		await view.user.keyboard("60{Enter}");
		await view.expectParity("enter-limit");
		await shows(view, "Limit", "10");
	});

	it("empties a lazy field from its blur listener", { requires: ["interactivity"] }, async () => {
		const view = await mount(TagEditor);
		await view.user.click(view.getByLabelText("Owner"));
		await view.user.keyboard("a{Tab}");
		await view.expectParity("owner-left");
		await shows(view, "Owner", "");
	});

	it("keeps the next draft of a committed field", { requires: ["interactivity"] }, async () => {
		const view = await mount(TagEditor);
		await view.user.click(view.getByLabelText("Label"));
		await view.user.keyboard("a{Enter}");
		await view.user.keyboard("bc");
		await view.expectParity("draft-kept");
		await expect.element(view.getByText("Edits: 3")).toBeVisible();
		await expect.element(view.getByLabelText("Label")).toHaveValue("bc");
	});
});
