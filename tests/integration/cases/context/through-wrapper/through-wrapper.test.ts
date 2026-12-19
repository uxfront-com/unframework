// context/through-wrapper: a wrapper that renders a provider and passes its own slot into it
// gives the content its consumer passes the provider's value, as Vue does (ADR-0157). Angular
// resolves projected content from where its consumer wrote it, so the wrapper's slot is a
// template there, rendered with its outlet's injector.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import ThroughWrapper from "./ThroughWrapper.uf.tsx";

describeTargets("context/through-wrapper", () => {
	it("context through a wrapper", { requires: ["context"] }, async () => {
		const view = await mount(ThroughWrapper);
		await view.expectParity("initial");
		// Through a locator first, so a render of nothing fails as a query that finds nothing (L8).
		await expect.element(view.getByText("direct", { exact: true })).toBeVisible();
		const names = [...view.container.querySelectorAll('[data-part="consumer"]')].map(
			(element: Element) => element.textContent,
		);
		expect(names).toEqual([
			"direct",
			"wrapped",
			"forwarded",
			"boxed",
			"titled",
			"outer",
			"shadowing",
			"none",
		]);
	});
});
