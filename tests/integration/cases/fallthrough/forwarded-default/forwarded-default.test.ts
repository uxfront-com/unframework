// fallthrough/forwarded-default: a page passes an `id` and a `data-extra` to a component whose
// root is a <Leaf> it forwards its default slot into, `<Leaf class="from-forward">{slots.default?.()}</Leaf>`
// (ADR-0118). They reach the leaf's <button> beside its own class, whether the forward is filled
// or empty, where the leaf shows its fallback (ADR-0144), and through the object form,
// `{{ default: () => slots.default?.() }}`, too.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Page from "./Page.uf.tsx";

describeTargets("fallthrough/forwarded-default", () => {
	it("attributes through a forwarded default slot", async () => {
		const view = await mount(Page);
		await view.expectParity("initial");
		await expect.element(view.getByRole("button", { name: "Run" })).toBeVisible();
		const rows = [...view.container.querySelectorAll<HTMLElement>('[data-part="leaf"]')].map(
			(leaf) => [
				leaf.id,
				leaf.dataset.extra,
				leaf.classList.contains("from-forward"),
				leaf.textContent,
			],
		);
		expect(rows).toEqual([
			["forwarded", "yes", true, "Run"],
			["object", "yes", true, "Go"],
			["empty", "yes", true, "Empty"],
		]);
	});
});
