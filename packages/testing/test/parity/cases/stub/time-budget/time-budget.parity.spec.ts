// What the page sends with a capture and with each accessibility snapshot: at most half of the time
// its test has left (src/browser/time-budget.ts). Both commands fall back to 30 seconds, so a
// budget the page forgot to send shows only in a test with a shorter limit, as here.
import { expect, onTestFinished } from "vitest";
import { commands } from "vitest/browser";

import "../../../../../src/setup.ts";
import { describeTargets, it, mount } from "../../../../../src/index.ts";
import "../../../dom-target.ts";

const LIMIT_MS = 20_000;

describeTargets("stub/time-budget", () => {
	it("sends at most half of the time the test has left", { timeout: LIMIT_MS }, async () => {
		const sent: Array<[command: string, budget: number | undefined]> = [];
		const { ufAriaSnapshot, ufVisualCapture } = commands;
		onTestFinished(() => {
			Object.assign(commands, { ufAriaSnapshot, ufVisualCapture });
		});
		commands.ufAriaSnapshot = (locator, timeBudget) => {
			sent.push(["ufAriaSnapshot", timeBudget]);
			return ufAriaSnapshot(locator, timeBudget);
		};
		commands.ufVisualCapture = (request) => {
			sent.push(["ufVisualCapture", request.timeBudget]);
			return ufVisualCapture(request);
		};
		const view = await mount({ html: "<p>Timed</p>" });
		await view.expectParity("initial");
		expect(view.container).toHaveTextContent("Timed");
		await expect(view.container).toHaveAriaTree("- paragraph: Timed");
		// L7's snapshot, L10's capture, then the matcher's snapshot.
		expect(sent.map(([command]) => command)).toEqual([
			"ufAriaSnapshot",
			"ufVisualCapture",
			"ufAriaSnapshot",
		]);
		for (const [command, budget] of sent) {
			expect(budget, command).toBeGreaterThan(0);
			expect(budget, command).toBeLessThanOrEqual(LIMIT_MS / 2);
		}
	});
});
