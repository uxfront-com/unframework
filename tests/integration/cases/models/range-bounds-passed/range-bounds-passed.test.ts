// models/range-bounds-passed: a slider component starts at its model, which the `min`, `max` or
// `step` its consumer passes allows and the browser's own bounds don't, on the component's root
// and on an element inside it that spreads the props' rest.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Desk from "./Desk.uf.tsx";

const SLIDERS = {
	"Max, root": "150",
	"Min, root": "-20",
	"Step, root": "2.5",
	"Static max, root": "150",
	"Lazy, root": "150",
	"Max, rest": "150",
	"Min, rest": "-20",
	"Step, rest": "2.5",
	"Max, rest first": "150",
	"Row, root": "150",
	"Model, root": "150",
	"Model, rest": "150",
};

describeTargets("models/range-bounds-passed", () => {
	it("shows the models", async () => {
		const view = await mount(Desk);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("150 150");
	});

	for (const [name, value] of Object.entries(SLIDERS)) {
		it(`starts at its model: ${name}`, async () => {
			const view = await mount(Desk);
			await expect.element(view.getByRole("slider", { name, exact: true })).toHaveValue(value);
		});
	}
});
