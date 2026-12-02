// bindings/dialog-closedby: `closedby` on a `<dialog>` renders as written, static or bound, on
// every target, Qwik's spread included (ADR-0132).
import { describeTargets, mountScenario } from "@unframework.dev/testing";
import { expect, it } from "vitest";

import CookieNotice from "./CookieNotice.uf.tsx";

describeTargets("bindings/dialog-closedby", () => {
	it("renders a static closedby and a bound one", async () => {
		const view = await mountScenario(CookieNotice, "close-request");
		await view.expectParity("close-request");
		await expect
			.element(view.getByRole("dialog", { name: "Tip" }))
			.toHaveAttribute("closedby", "any");
		await expect
			.element(view.getByRole("dialog", { name: "Cookies" }))
			.toHaveAttribute("closedby", "closerequest");
	});

	it("renders another bound keyword", async () => {
		const view = await mountScenario(CookieNotice, "locked");
		await view.expectParity("locked");
		await expect
			.element(view.getByRole("dialog", { name: "Cookies" }))
			.toHaveAttribute("closedby", "none");
	});
});
