// A page that is busy for six seconds as the harness reads its accessibility tree: the snapshot is
// only slow, so L7 waits for it (its time budget, src/browser/time-budget.ts).
import { expect } from "vitest";
import { commands } from "vitest/browser";

import "../../../../../src/setup.ts";
import { describeTargets, it, mount } from "../../../../../src/index.ts";
import "../../../dom-target.ts";

/** Longer than the harness's action timeout, which bounded the snapshot before. */
const BUSY_MS = 6000;

describeTargets("stub/slow-aria", () => {
	it("reads the accessibility tree of a page that is busy for longer than five seconds", async () => {
		const view = await mount({ html: "<p>Slow</p>" });
		// The page gets busy as soon as the first snapshot is asked for.
		const read = commands.ufAriaSnapshot;
		commands.ufAriaSnapshot = (...args) => {
			commands.ufAriaSnapshot = read;
			setTimeout(() => {
				const end = Date.now() + BUSY_MS;
				while (Date.now() < end) {
					// Busy.
				}
			}, 0);
			return read(...args);
		};
		await view.expectParity("initial");
		expect(view.container.textContent).toBe("Slow");
	});
});
