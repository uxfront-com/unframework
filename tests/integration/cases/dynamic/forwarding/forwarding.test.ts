// dynamic/forwarding: a frame passes its title and default slots on through `<component is>`
// (ADR-0054's forwarding), to whichever child its prop chooses: one that tests its default slot,
// and one that renders it with a fallback (ADR-0144). Forwarding keeps presence: where the
// gallery fills nothing, the child shows its own fallback.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import { expect } from "vitest";

import Gallery from "./Gallery.uf.tsx";

describeTargets("dynamic/forwarding", () => {
	it("renders the forwarded fills and the fallbacks", async () => {
		const view = await mount(Gallery);
		await view.expectParity("initial");
		await expect
			.element(view.getByRole("region", { name: "Card" }).getByRole("heading", { level: 3 }))
			.toHaveTextContent("Sunset");
		await expect
			.element(view.getByRole("region", { name: "Panel" }).getByRole("heading", { level: 4 }))
			.toHaveTextContent("Dawn");
		await expect
			.element(view.getByRole("region", { name: "Empty" }).getByRole("heading", { level: 4 }))
			.toHaveTextContent("Untitled");
		await expect
			.element(view.getByRole("region", { name: "Card" }))
			.toHaveTextContent("SunsetWarm light.");
		const panel = view.getByRole("region", { name: "Panel" }).element();
		expect(panel.querySelector(".body")?.textContent).toBe("First light.");
		expect(view.getByRole("region", { name: "Empty" }).element().querySelector(".body")).toBeNull();
		await expect
			.element(view.getByRole("region", { name: "Bare" }))
			.toHaveTextContent("UntitledNo body");
	});
});
