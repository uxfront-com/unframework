// bindings/bound-playsinline: a `playsinline` bound to a boolean is presence on every target,
// `true` as an empty attribute and `false` as none (ADR-0132).
import { describeTargets, mountScenario } from "@unframework.dev/testing";
import { expect, it } from "vitest";

import ProductClip from "./ProductClip.uf.tsx";

describeTargets("bindings/bound-playsinline", () => {
	it("renders playsinline when the prop is true", async () => {
		const view = await mountScenario(ProductClip, "inline");
		await view.expectParity("inline");
		await expect.element(view.getByLabelText("Product clip")).toHaveAttribute("playsinline", "");
	});

	it("leaves playsinline out when the prop is false", async () => {
		const view = await mountScenario(ProductClip, "fullscreen");
		await view.expectParity("fullscreen");
		const clip = view.getByLabelText("Product clip");
		await expect.element(clip).toHaveAttribute("width", "320");
		await expect.element(clip).not.toHaveAttribute("playsinline");
	});
});
