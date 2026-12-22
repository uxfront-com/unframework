// models/range-bounds: a slider starts at its model, which its bound `min`, `max` or `step` allows
// and the browser's own bounds don't, wherever the source writes the bound, in a spread too,
// and on a slider that is its component's root.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Mixer from "./Mixer.uf.tsx";

const SLIDERS = {
	"Max after": "150",
	"Max before": "150",
	"Lazy after": "150",
	"Lazy before": "150",
	"Min after": "-20",
	"Min before": "-20",
	"Step after": "2.5",
	"Step before": "2.5",
	"Spread after": "150",
	"Max after, root": "150",
	"Lazy after, root": "150",
	"Min after, root": "-20",
	"Step after, root": "2.5",
	"Spread after, root": "150",
};

describeTargets("models/range-bounds", () => {
	it("shows the models", async () => {
		const view = await mount(Mixer);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("150 -20 2.5");
	});

	for (const [name, value] of Object.entries(SLIDERS)) {
		it(`starts at its model: ${name}`, async () => {
			const view = await mount(Mixer);
			await expect.element(view.getByRole("slider", { name, exact: true })).toHaveValue(value);
		});
	}
});
