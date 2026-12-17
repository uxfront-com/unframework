import Children from "virtual:uf-angular/write-backs/Children";
import Choices from "virtual:uf-angular/write-backs/Choices";
import Forms from "virtual:uf-angular/write-backs/Forms";
import Names from "virtual:uf-angular/write-backs/Names";
import Places from "virtual:uf-angular/write-backs/Places";
import Removed from "virtual:uf-angular/write-backs/Removed";
import Typing from "virtual:uf-angular/write-backs/Typing";
// What shows a `v-model` again after other code wrote it back (src/show-model.ts), in Chromium: the
// suite that Angular and Qwik share.
import { afterEach } from "vitest";

import { writeBackShapes } from "../../codegen/test/write-back-shapes.ts";
import { cleanup, render } from "./browser.ts";

const shapes: Record<string, unknown> = {
	Children,
	Choices,
	Forms,
	Names,
	Places,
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
