// A slider that takes its bounds from its consumer (ADR-0118) shows its model, which the browser's
// own bounds, 0 to 100 in steps of 1, would change if the value were written first.
import Slider from "virtual:uf-angular/probe/Slider";
import { afterEach, expect, it } from "vitest";

import { cleanup, render } from "./browser.ts";

afterEach(cleanup);

it.each([
	[{ max: "200" }, 150, "150"],
	[{ min: "-50" }, -20, "-20"],
	[{ step: "0.5" }, 2.5, "2.5"],
])("starts a slider at its model with its consumer's %o", async (ufAttributes, level, shown) => {
	const { container } = await render(Slider, [], { level, ufAttributes });
	expect(container.querySelector("input")!.value).toBe(shown);
});
