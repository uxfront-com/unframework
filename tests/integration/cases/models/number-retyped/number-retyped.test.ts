// models/number-retyped: a number typed over another keeps its minus sign, its decimal point and
// its exponent while it is half typed, as on Vue, and the field still shows a model set elsewhere.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import type { View } from "@unframework.dev/testing";
import { expect } from "vitest";

import Thermostat from "./Thermostat.uf.tsx";

const FIELDS = ["Temperature", "Step", "Limit", "Offset"];

/** The status lists each field's model in the fields' order. */
async function holds(view: View, name: string, model: string) {
	const models = () =>
		view
			.getByRole("status")
			.element()
			.textContent?.match(/\[[^\]]*\]/g) ?? [];
	await expect.poll(() => models()[FIELDS.indexOf(name)]).toBe(`[${model}]`);
}

async function shows(view: View, name: string, text: string) {
	const field = view.getByLabelText(name).element() as HTMLInputElement;
	await expect.poll(() => field.value).toBe(text);
}

describeTargets("models/number-retyped", () => {
	it("shows the numbers in the fields", async () => {
		const view = await mount(Thermostat);
		await view.expectParity("initial");
		await expect.element(view.getByRole("status")).toHaveTextContent("[1] [1] [1] [1] number");
	});

	it("keeps a minus sign", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Temperature"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("minus");
		await shows(view, "Temperature", "-5");
		await holds(view, "Temperature", "-5");
		await expect.element(view.getByRole("status")).toHaveTextContent("[-5] [1] [1] [1] number");
	});

	it("keeps a decimal point", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Temperature"));
		await view.user.keyboard("1");
		// One step, so no trace holds a half-typed `1.`: Chromium reads it as "" on macOS and as "1"
		// on Linux. The keys are still pressed one at a time, and each target renders between them.
		await view.user.keyboard(".5");
		await view.expectParity("point");
		await shows(view, "Temperature", "1.5");
		await holds(view, "Temperature", "1.5");
		await expect.element(view.getByRole("status")).toHaveTextContent("[1.5] [1] [1] [1] number");
	});

	it("keeps an exponent", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Temperature"));
		await view.user.keyboard("2");
		await view.user.keyboard("e");
		await view.user.keyboard("0");
		await view.expectParity("exponent");
		await shows(view, "Temperature", "2e0");
		await holds(view, "Temperature", "2");
		await expect.element(view.getByRole("status")).toHaveTextContent("[2] [1] [1] [1] number");
	});

	it("shows a model set over a typed number", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Temperature"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.user.click(view.getByRole("button", { name: "Ten" }));
		await view.expectParity("set-over-number");
		await shows(view, "Temperature", "10");
		await holds(view, "Temperature", "10");
	});

	it("shows a model set over a lone minus sign", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Temperature"));
		await view.user.keyboard("-");
		await holds(view, "Temperature", "");
		await view.user.click(view.getByRole("button", { name: "Ten" }));
		await shows(view, "Temperature", "10");
		await holds(view, "Temperature", "10");
		await view.user.tripleClick(view.getByLabelText("Temperature"));
		await view.user.keyboard("-");
		await holds(view, "Temperature", "");
		// The number the field held before the sign, which a framework may take for no change.
		await view.user.click(view.getByRole("button", { name: "Ten" }));
		await view.expectParity("set-over-minus");
		await shows(view, "Temperature", "10");
	});

	it("keeps a minus sign where the field listens", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Step"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("listens");
		await shows(view, "Step", "-5");
		await holds(view, "Step", "-5");
	});

	it("keeps a minus sign in a lazy field", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Limit"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.user.keyboard("{Tab}");
		await view.expectParity("lazy");
		await shows(view, "Limit", "-5");
		await holds(view, "Limit", "-5");
	});

	it("keeps a minus sign at a component's root", { requires: ["interactivity"] }, async () => {
		const view = await mount(Thermostat);
		await view.user.tripleClick(view.getByLabelText("Offset"));
		await view.user.keyboard("-");
		await view.user.keyboard("5");
		await view.expectParity("root");
		await shows(view, "Offset", "-5");
		await holds(view, "Offset", "-5");
	});
});
