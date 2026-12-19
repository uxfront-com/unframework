// events/component-timers: a consumer's inline handlers on a component may read the client's
// globals, like `setTimeout` and `queueMicrotask`, on an event the component declares (`save`)
// and on a native one that falls through to its root (`click`, ADR-0118). Vue's template reads
// only the component's bindings and a short list of globals, so such a handler runs from the
// script (ADR-0047), where the timer starts; in the template it threw
// `_ctx.setTimeout is not a function`. A handler the template holds stays there.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Scheduler from "./Scheduler.uf.tsx";

describeTargets("events/component-timers", () => {
	it("renders the buttons and an empty log", async () => {
		const view = await mount(Scheduler);
		await view.expectParity("initial");
		await expect.element(view.getByRole("button", { name: "Later" })).toBeVisible();
	});

	it(
		"runs the handlers that start a timer and queue a microtask",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Scheduler);
			const entries = view.getByRole("list", { name: "Log" }).getByRole("listitem");
			await view.user.click(view.getByRole("button", { name: "Later" }));
			await expect.element(entries.first()).toHaveTextContent("timer Later");
			await view.user.click(view.getByRole("button", { name: "Soon" }));
			await expect.element(entries.nth(2)).toHaveTextContent("microtask Soon");
			await view.user.click(view.getByRole("button", { name: "Native" }));
			await expect.element(entries.nth(3)).toHaveTextContent("timer click");
			await view.user.click(view.getByRole("button", { name: "Plain" }));
			await expect.element(entries.nth(4)).toHaveTextContent("plain Plain");
			await view.expectParity("used");
			expect(entries.elements().map((entry) => entry.textContent)).toEqual([
				"timer Later",
				"now Soon",
				"microtask Soon",
				"timer click",
				"plain Plain",
			]);
		},
	);
});
