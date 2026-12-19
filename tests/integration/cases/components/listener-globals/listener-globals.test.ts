// components/listener-globals: a consumer's inline handlers on a component may read the client's
// globals, like `setTimeout` and `requestAnimationFrame`, on an event the component declares (`save`)
// and on a native one that falls through to its root (`click`, ADR-0118). Vue's template reads
// only the component's bindings and a short list of globals, so such a handler runs from the
// script (ADR-0047), where the timer starts; in the template it threw
// `_ctx.setTimeout is not a function`. A handler the template holds stays there. Each step
// settles over two animation frames, after the timer and the frame have run.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Scheduler from "./Scheduler.uf.tsx";

describeTargets("components/listener-globals", () => {
	it("renders the buttons and an empty log", async () => {
		const view = await mount(Scheduler);
		await view.expectParity("initial");
		await expect.element(view.getByRole("button", { name: "Later" })).toBeVisible();
	});

	it(
		"runs the handlers that start a timer and request a frame",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount(Scheduler);
			await view.user.click(view.getByRole("button", { name: "Later" }));
			await view.user.click(view.getByRole("button", { name: "Soon" }));
			await view.user.click(view.getByRole("button", { name: "Native" }));
			await view.user.click(view.getByRole("button", { name: "Plain" }));
			await view.expectParity("used");
			const entries = view.getByRole("list", { name: "Log" }).getByRole("listitem");
			await expect.element(entries.nth(4)).toHaveTextContent("plain Plain");
			expect(entries.elements().map((entry) => entry.textContent)).toEqual([
				"timer Later",
				"now Soon",
				"frame Soon",
				"timer click",
				"plain Plain",
			]);
		},
	);
});
