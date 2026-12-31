// What the harness evens out between the engines' input and captures (ADR-0191), on the stub
// target, whose suite runs in Chromium alone: each test stages what the other engine does, and the
// nightly proves the fix in that engine.
import { expect } from "vitest";

import "../../../../../src/setup.ts";
import { describeTargets, it, mount } from "../../../../../src/index.ts";
import type { StubComponent } from "../../../dom-target.ts";
import "../../../dom-target.ts";

const compositions = ["compositionstart", "compositionupdate", "compositionend"];

/** A field that lists the compositions it sees, and composes on each input, as Firefox's fill does. */
function composing(seen: Array<string>): StubComponent {
	return {
		html: '<label>Name <input type="text"></label>',
		setup(container, _emit, signal) {
			const field = container.querySelector("input")!;
			for (const type of compositions) {
				field.addEventListener(type, () => seen.push(type), { signal });
			}
			field.addEventListener(
				"input",
				() => {
					for (const type of compositions) {
						field.dispatchEvent(new CompositionEvent(type, { bubbles: true }));
					}
				},
				{ signal },
			);
		},
	};
}

describeTargets("stub/engine-input", () => {
	it("shows a component no composition while a field is filled or cleared, and each one after", async () => {
		const seen: Array<string> = [];
		const view = await mount(composing(seen));
		const field = view.getByRole("textbox");
		await view.user.fill(field, "Ada");
		await view.user.clear(field);
		expect(seen).toEqual([]);
		await view.user.type(field, "b");
		await view.expectParity("typed");
		expect(seen).toEqual(compositions);
	});

	it("moves onto an option of a list, scrolled out of view too, and refuses a disabled one", async () => {
		const view = await mount({
			html: `<label>Size <select multiple size="3" style="padding: 5px; border: 3px solid">${["a", "b", "c", "d", "e", "f"].map((name) => `<option${name === "b" ? " disabled" : ""}>${name}</option>`).join("")}</select></label>`,
		});
		const list = view.getByRole("listbox").element() as HTMLSelectElement;
		await view.user.click(view.getByRole("option", { name: "a" }));
		expect(list.value).toBe("a");
		await view.user.click(view.getByRole("option", { name: "f" }));
		expect([...list.selectedOptions].map((option) => option.value)).toEqual(["f"]);
		await view.expectParity("chosen");
		await expect(view.user.click(view.getByRole("option", { name: "b" }))).rejects.toThrow(
			"is disabled",
		);
	});
});
