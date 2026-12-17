// models/shared-in-list: one `v-model` printed more than once, in a list and in a slot the child may
// render more than once. Every copy shows the model, and the one the person types in keeps its text.
// What the other copies show beside a draft (`2e3`, `x `, a lazy field's) is the Qwik target's own
// test (behaviour.browser.test.ts): React's copies show the draft too. So a draft here is one step.
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import type { View } from "@unframework.dev/testing";
import { expect } from "vitest";

import SharedField from "./SharedField.uf.tsx";
import type { SharedFieldProps } from "./SharedField.uf.tsx";

/** A field by its label, inside the group of one of the slot's places where it has several. */
const field = (view: View<SharedFieldProps>, name: string, group?: string) =>
	(group === undefined ? view : view.getByRole("group", { name: group })).getByLabelText(name);

async function shows(view: View<SharedFieldProps>, name: string, text: string, group?: string) {
	const element = () => field(view, name, group).element() as HTMLInputElement;
	await expect.poll(() => element().value).toBe(text);
}

describeTargets("models/shared-in-list", () => {
	it("mounts a list of number fields on one model", async () => {
		const view = await mountScenario(SharedField, "rows");
		await view.expectParity("rows");
		await expect.element(field(view, "Many a")).toHaveValue(1);
		await expect.element(field(view, "Many b")).toHaveValue(1);
	});

	it("shows a number typed in either field in both", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "rows");
		await view.user.tripleClick(field(view, "Many a"));
		await view.user.keyboard("7");
		await view.expectParity("rows-first");
		await shows(view, "Many a", "7");
		await shows(view, "Many b", "7");
		await view.user.tripleClick(field(view, "Many b"));
		await view.user.keyboard("8");
		await view.expectParity("rows-second");
		await shows(view, "Many a", "8");
		await shows(view, "Many b", "8");
	});

	it("keeps a minus sign where it is typed", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "rows");
		await view.user.tripleClick(field(view, "Many a"));
		await view.user.keyboard("-");
		await view.expectParity("rows-sign");
		await shows(view, "Many b", "");
		await view.user.keyboard("5");
		await view.expectParity("rows-minus");
		await shows(view, "Many a", "-5");
		await shows(view, "Many b", "-5");
	});

	it("mounts a list of text fields with modifiers", async () => {
		const view = await mountScenario(SharedField, "notes");
		await view.expectParity("notes");
		await expect.element(field(view, "Place b")).toHaveValue("Rome");
		await expect.element(field(view, "Count b")).toHaveValue("1");
	});

	it("shares a trimmed field's text", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "notes");
		await view.user.click(field(view, "Title a"));
		await view.user.keyboard("x y");
		await view.expectParity("notes-trim");
		await shows(view, "Title a", "x y");
		await shows(view, "Title b", "x y");
	});

	it("shares a lazy field's text as it commits", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "notes");
		await view.user.tripleClick(field(view, "Place a"));
		await view.user.keyboard("Oslo{Tab}");
		await view.expectParity("notes-lazy");
		await shows(view, "Place a", "Oslo");
		await shows(view, "Place b", "Oslo");
	});

	it("shares a number modifier's text", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "notes");
		await view.user.tripleClick(field(view, "Count b"));
		await view.user.keyboard("2.5");
		await view.expectParity("notes-number");
		await shows(view, "Count a", "2.5");
		await shows(view, "Count b", "2.5");
	});

	it("shares a trimmed textarea's text", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "notes");
		await view.user.click(field(view, "Story b"));
		await view.user.keyboard("x y");
		await view.expectParity("notes-textarea");
		await shows(view, "Story a", "x y");
		await shows(view, "Story b", "x y");
	});

	it("mounts a list in a list", async () => {
		const view = await mountScenario(SharedField, "grid");
		await view.expectParity("grid");
		await expect.element(field(view, "b2")).toHaveValue(1);
	});

	it("keeps each row its field as rows move", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "grid");
		await view.user.tripleClick(field(view, "a1"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("grid-typed");
		for (const name of ["a1", "a2", "b1", "b2"]) {
			await shows(view, name, "-5");
		}
		await view.user.click(view.getByRole("button", { name: "Reverse" }));
		await view.expectParity("grid-reversed");
		await view.user.tripleClick(field(view, "b2"));
		await view.user.keyboard("2");
		await view.expectParity("grid-reversed-typed");
		for (const name of ["a1", "a2", "b1", "b2"]) {
			await shows(view, name, "2");
		}
		await view.user.click(view.getByRole("button", { name: "Drop" }));
		await view.user.click(view.getByRole("button", { name: "Restore" }));
		await view.expectParity("grid-restored");
		await shows(view, "a1", "2");
		await shows(view, "a2", "2");
	});

	it("mounts a field in slots that may repeat", async () => {
		const view = await mountScenario(SharedField, "slots");
		await view.expectParity("slots");
		await expect.element(field(view, "Both", "Twice second")).toHaveValue(1);
		await expect.element(field(view, "One")).toHaveValue(1);
	});

	it("keeps a number typed in a slot's first copy", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "slots");
		await view.user.tripleClick(field(view, "Both", "Twice first"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("slots-first-minus");
		await shows(view, "Both", "-5", "Twice first");
		await shows(view, "Both", "-5", "Twice second");
		await view.user.tripleClick(field(view, "Both", "Twice first"));
		await view.user.keyboard("1");
		await view.user.keyboard(".5");
		await view.expectParity("slots-first-point");
		await shows(view, "Both", "1.5", "Twice first");
		await shows(view, "Both", "1.5", "Twice second");
	});

	it("keeps a number typed in a slot's second copy", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "slots");
		await view.user.tripleClick(field(view, "Both", "Twice second"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("slots-second-minus");
		await shows(view, "Both", "-5", "Twice first");
		await shows(view, "Both", "-5", "Twice second");
		await view.user.tripleClick(field(view, "Both", "Twice second"));
		await view.user.keyboard("1");
		await view.user.keyboard(".5");
		await view.expectParity("slots-second-point");
		await shows(view, "Both", "1.5", "Twice first");
		await shows(view, "Both", "1.5", "Twice second");
	});

	it("keeps a number typed in a slot's one copy", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "slots");
		await view.user.tripleClick(field(view, "One"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("slots-one-minus");
		await shows(view, "One", "-5");
		await view.user.tripleClick(field(view, "One"));
		await view.user.keyboard("1");
		await view.user.keyboard(".5");
		await view.expectParity("slots-one-point");
		await shows(view, "One", "1.5");
		await view.user.tripleClick(field(view, "One"));
		await view.user.keyboard("2e");
		await view.user.keyboard("3");
		await view.expectParity("slots-one-exponent");
		await shows(view, "One", "2e3");
	});

	it("shows the model where the slot moves", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "slots");
		await view.user.tripleClick(field(view, "Moved"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("slots-moved-minus");
		await shows(view, "Moved", "-5");
		await view.user.tripleClick(field(view, "Moved"));
		await view.user.keyboard("1");
		await view.user.keyboard(".5");
		await view.expectParity("slots-moved-point");
		await shows(view, "Moved", "1.5");
		await view.user.click(view.getByRole("button", { name: "Move Place" }));
		await view.expectParity("slots-moved");
		await shows(view, "Moved", "1.5", "Place bottom");
	});

	it("mounts fields with a template ref of their own", async () => {
		const view = await mountScenario(SharedField, "owned");
		await view.expectParity("owned");
		await expect.element(field(view, "Both", "Twice second")).toHaveValue(1);
	});

	it("fills a repeated field's own template ref", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "owned");
		await view.user.tripleClick(field(view, "One"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.user.tripleClick(field(view, "Both", "Twice first"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("owned-first");
		await shows(view, "One", "-5");
		await shows(view, "Both", "-5", "Twice first");
		await shows(view, "Both", "-5", "Twice second");
		await view.user.tripleClick(field(view, "Both", "Twice second"));
		await view.user.keyboard("-");
		await view.user.keyboard("6");
		await view.user.click(field(view, "Story", "Pages first"));
		await view.user.keyboard("x y");
		await view.expectParity("owned-second");
		await shows(view, "Both", "-6", "Twice first");
		await shows(view, "Both", "-6", "Twice second");
		await shows(view, "Story", "x y", "Pages first");
		await shows(view, "Story", "x y", "Pages second");
		await view.user.click(view.getByRole("button", { name: "Check" }));
		await view.user.click(view.getByRole("button", { name: "Focus" }));
		await view.expectParity("owned-focused");
		await expect
			.element(view.getByRole("status"))
			.toHaveTextContent("[-5] [-6] [x y] INPUT TEXTAREA");
		await expect.element(field(view, "One")).toHaveFocus();
	});

	it("mounts repeated fields in transitions", async () => {
		const view = await mountScenario(SharedField, "faded");
		await view.expectParity("faded");
		await expect.element(field(view, "Bare", "Bare second")).toHaveValue(1);
	});

	it("keeps a number typed in a transition's field", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(SharedField, "faded");
		await view.user.tripleClick(field(view, "One"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.user.tripleClick(field(view, "Both", "Twice first"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.user.tripleClick(field(view, "Bare", "Bare first"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("faded-first");
		await shows(view, "One", "-5");
		await shows(view, "Both", "-5", "Twice first");
		await shows(view, "Both", "-5", "Twice second");
		await shows(view, "Bare", "-5", "Bare first");
		await shows(view, "Bare", "-5", "Bare second");
		await view.user.tripleClick(field(view, "Both", "Twice second"));
		await view.user.keyboard("-");
		await view.user.keyboard("6");
		await view.user.tripleClick(field(view, "Bare", "Bare second"));
		await view.user.keyboard("-");
		await view.user.keyboard("6");
		await view.expectParity("faded-second");
		await shows(view, "Both", "-6", "Twice first");
		await shows(view, "Both", "-6", "Twice second");
		await shows(view, "Bare", "-6", "Bare first");
		await shows(view, "Bare", "-6", "Bare second");
		await view.user.click(view.getByRole("button", { name: "Check" }));
		await view.user.click(view.getByRole("button", { name: "Focus" }));
		await view.expectParity("faded-focused");
		await expect.element(view.getByRole("status")).toHaveTextContent("[-5] [-6] [-6] INPUT");
		await expect.element(field(view, "One")).toHaveFocus();
	});
});
