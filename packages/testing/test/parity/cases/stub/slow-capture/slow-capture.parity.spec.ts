// A page that is busy for six seconds as the harness captures it: the capture is only slow, so
// L10 waits for it (the capture's time budget, src/browser/time-budget.ts).
import { expect } from "vitest";

import "../../../../../src/setup.ts";
import { describeTargets, it, mount } from "../../../../../src/index.ts";
import "../../../dom-target.ts";

/** Longer than the harness's action timeout, which bounded each screenshot before. */
const BUSY_MS = 6000;

describeTargets("stub/slow-capture", () => {
	it("captures a page that is busy for longer than five seconds", async () => {
		const view = await mount({ html: "<p>Slow</p>" });
		// The harness marks the container right before it asks for the capture.
		const observer = new MutationObserver(() => {
			if (view.container.hasAttribute("data-uf-capture")) {
				observer.disconnect();
				setTimeout(() => {
					const end = Date.now() + BUSY_MS;
					while (Date.now() < end) {
						// Busy.
					}
				}, 50);
			}
		});
		observer.observe(view.container, { attributes: true });
		await view.expectParity("initial");
		expect(view.container.textContent).toBe("Slow");
	});
});
