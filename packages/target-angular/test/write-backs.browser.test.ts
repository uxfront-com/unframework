import Children from "virtual:uf-angular/write-backs/Children";
import Choices from "virtual:uf-angular/write-backs/Choices";
import Forms from "virtual:uf-angular/write-backs/Forms";
import Names from "virtual:uf-angular/write-backs/Names";
import Places from "virtual:uf-angular/write-backs/Places";
import Radios from "virtual:uf-angular/write-backs/Radios";
import Removed from "virtual:uf-angular/write-backs/Removed";
import Typing from "virtual:uf-angular/write-backs/Typing";
// What shows a `v-model` again after other code wrote it back (src/show-model.ts), in Chromium: the
// suite that Angular and Qwik share.
import { afterEach, expect, it } from "vitest";

import { writeBackShapes } from "../../codegen/test/write-back-shapes.ts";
import { cleanup, render } from "./browser.ts";

const shapes: Record<string, unknown> = {
	Children,
	Choices,
	Forms,
	Names,
	Places,
	Radios,
	Removed,
	Typing,
};

afterEach(cleanup);

writeBackShapes(async (name) => {
	const { container, mounted } = await render(shapes[name], []);
	return {
		container,
		async act(action) {
			await action();
			await mounted.settle();
		},
	};
});

// Angular renders in a later task, so a person can type in between. These events come in one task, so
// the edit is there when the render is done.
it("keeps what is typed into a lazy field between its write back and the render", async () => {
	const view = await render(Typing, []);
	const field = view.get<HTMLInputElement>('[aria-label="cleared"]');
	field.focus();
	field.value = "ab";
	field.dispatchEvent(new Event("change", { bubbles: true }));
	field.value = "abc";
	field.dispatchEvent(new Event("input", { bubbles: true }));
	await view.mounted.settle();
	expect(field.value).toBe("abc");
});
